using System;
using BlockBurst.Audio;
using BlockBurst.Core;
using BlockBurst.Gameplay;
using BlockBurst.Network;
using BlockBurst.UI;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace BlockBurst
{
    public sealed class GameBootstrap : MonoBehaviour
    {
        private static bool _initialized;

        private PlayerProgressData _progress;
        private ProceduralAudio _audio;
        private ApiClient _api;
        private FrontPageView _frontPage;
        private GameplayView _gameplay;
        private ModalsView _modals;
        private AuthProfileView _authProfile;

        private ModalKind _openModal = ModalKind.None;

        private static readonly (int coins, int hammers)[] DailyRewards =
        {
            (100, 0),
            (150, 1),
            (220, 0),
            (250, 1),
            (350, 0),
            (400, 2),
            (750, 3)
        };

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void EnsureBootstrapped()
        {
#if UNITY_2023_1_OR_NEWER
            if (_initialized || FindFirstObjectByType<GameBootstrap>() != null) return;
#else
            if (_initialized || FindObjectOfType<GameBootstrap>() != null) return;
#endif
            GameObject go = new GameObject("BlockBurstGame");
            go.AddComponent<GameBootstrap>();
        }

        private void Awake()
        {
            if (_initialized)
            {
                Destroy(gameObject);
                return;
            }
            _initialized = true;
            DontDestroyOnLoad(gameObject);

            Application.targetFrameRate = 60;
            Screen.orientation = ScreenOrientation.Portrait;

            _progress = PlayerProgressData.Load();
            _audio = gameObject.AddComponent<ProceduralAudio>();
            _audio.SoundEnabled = _progress.SoundEnabled;
            _api = gameObject.AddComponent<ApiClient>();

            EnsureCameraAndEventSystem();
            Canvas canvas = CreateResponsiveCanvas();

            _frontPage = gameObject.AddComponent<FrontPageView>();
            _frontPage.Build(canvas.transform);

            _gameplay = gameObject.AddComponent<GameplayView>();
            _gameplay.Build(canvas.transform, canvas, _progress, _audio);
            _gameplay.gameObject.SetActive(false);

            _modals = gameObject.AddComponent<ModalsView>();
            _modals.Build(canvas.transform);

            _authProfile = gameObject.AddComponent<AuthProfileView>();
            _authProfile.Build(canvas.transform);

            BindEvents();
            HydrateInitialSession();
        }

        private void HydrateInitialSession()
        {
            if (!_progress.IsLoggedIn)
            {
                _frontPage.gameObject.SetActive(false);
                _gameplay.gameObject.SetActive(false);
                _authProfile.ShowAuth(false);
                return;
            }

            // Optimistically show front page while validating session with backend
            ShowFrontPage();
            _api.GetMe(
                _progress.AuthToken,
                res =>
                {
                    ApiClient.ApplyToProgress(_progress, res.user, res.playerData);
                    _authProfile.HideAuth();
                    ShowFrontPage();
                    _gameplay.SyncExternalProgress();
                },
                _ =>
                {
                    _progress.ClearSession();
                    _frontPage.gameObject.SetActive(false);
                    _gameplay.gameObject.SetActive(false);
                    _modals.Hide();
                    _authProfile.ShowAuth(false, "Session expired. Please log in again.");
                }
            );
        }

        private void BindEvents()
        {
            _authProfile.OnLoginSubmitted += (email, password) =>
            {
                _api.Login(
                    email,
                    password,
                    res =>
                    {
                        _audio.PlayReward();
                        ApiClient.ApplyToProgress(_progress, res.user, res.playerData, res.token);
                        _authProfile.HideAuth();
                        ShowFrontPage();
                        _gameplay.SyncExternalProgress();
                    },
                    err => _authProfile.SetAuthError(err)
                );
            };

            _authProfile.OnRegisterSubmitted += (name, email, password, avatarId) =>
            {
                _api.Register(
                    name,
                    email,
                    password,
                    avatarId,
                    res =>
                    {
                        _audio.PlayReward();
                        ApiClient.ApplyToProgress(_progress, res.user, res.playerData, res.token);
                        _authProfile.HideAuth();
                        ShowFrontPage();
                        _gameplay.SyncExternalProgress();
                    },
                    err => _authProfile.SetAuthError(err)
                );
            };

            _authProfile.OnProfileSaved += (name, username, avatarId) =>
            {
                _api.UpdateProfile(
                    _progress.AuthToken,
                    name,
                    username,
                    avatarId,
                    res =>
                    {
                        _audio.PlayReward();
                        ApiClient.ApplyToProgress(_progress, res.user, null);
                        _authProfile.ShowProfile(_progress);
                        _authProfile.SetProfileMessage("Profile saved!", false);
                        _frontPage.Refresh(_progress, IsDailyAvailable());
                        _gameplay.SyncExternalProgress();
                    },
                    err => _authProfile.SetProfileMessage(err, true)
                );
            };

            _authProfile.OnLogoutRequested += PerformLogout;
            _authProfile.OnOpenWalletRequested += () => OpenModal(ModalKind.Wallet);

            _frontPage.OnPlayClicked += () =>
            {
                _audio.PlayClick();
                _frontPage.gameObject.SetActive(false);
                _gameplay.gameObject.SetActive(true);
                _gameplay.StartNewRun();
            };

            _frontPage.OnSettingsClicked += () => OpenModal(ModalKind.Settings);
            _frontPage.OnDailyClicked += () => OpenModal(ModalKind.Daily);
            _frontPage.OnShopClicked += () => OpenModal(ModalKind.Shop);
            _frontPage.OnProfileClicked += () => { _audio.PlayClick(); _authProfile.ShowProfile(_progress); };
            _frontPage.OnWalletClicked += () => OpenModal(ModalKind.Wallet);

            _gameplay.OnExitHomeRequested += () =>
            {
                _gameplay.gameObject.SetActive(false);
                ShowFrontPage();
            };

            _gameplay.OnOpenShopRequested += () => OpenModal(ModalKind.Shop);
            _gameplay.OnOpenWalletRequested += () => OpenModal(ModalKind.Wallet);
            _gameplay.OnOpenProfileRequested += () => _authProfile.ShowProfile(_progress);

            _gameplay.OnProgressDelta += (score, xpEarned, coinsEarned, linesClearedDelta, hammersDelta, refreshesDelta, gameEnded) =>
            {
                if (!_progress.IsLoggedIn) return;
                _api.SyncGame(
                    _progress.AuthToken,
                    score,
                    xpEarned,
                    coinsEarned,
                    linesClearedDelta,
                    hammersDelta,
                    refreshesDelta,
                    gameEnded,
                    res =>
                    {
                        ApiClient.ApplyToProgress(_progress, null, res.playerData);
                        _frontPage.Refresh(_progress, IsDailyAvailable());
                        _gameplay.SyncExternalProgress();
                    }
                );
            };

            _gameplay.OnInlineConsumableRequested += (itemId, onSuccess) =>
            {
                if (!_progress.IsLoggedIn) return;
                _api.PurchaseItem(
                    _progress.AuthToken,
                    "consumable",
                    itemId,
                    res =>
                    {
                        _audio.PlayReward();
                        ApiClient.ApplyToProgress(_progress, null, res.playerData);
                        _frontPage.Refresh(_progress, IsDailyAvailable());
                        _gameplay.SyncExternalProgress();
                        onSuccess?.Invoke();
                    },
                    _ => OpenModal(ModalKind.Wallet)
                );
            };

            _modals.OnClosed += () =>
            {
                _audio.PlayClick();
                _openModal = ModalKind.None;
            };

            _modals.OnToggleSound += () =>
            {
                _progress.SoundEnabled = !_progress.SoundEnabled;
                _audio.SoundEnabled = _progress.SoundEnabled;
                _audio.PlayClick();
                _progress.Save();
                RefreshOpenModal();
            };

            _modals.OnToggleHaptics += () =>
            {
                _audio.PlayClick();
                _progress.HapticsEnabled = !_progress.HapticsEnabled;
                _progress.Save();
                RefreshOpenModal();
            };

            _modals.OnToggleGhost += () =>
            {
                _audio.PlayClick();
                _progress.GhostPreview = !_progress.GhostPreview;
                _progress.Save();
                RefreshOpenModal();
            };

            _modals.OnClaimDaily += () =>
            {
                if (!IsDailyAvailable()) return;
                if (!_progress.IsLoggedIn) return;
                _api.ClaimDaily(
                    _progress.AuthToken,
                    res =>
                    {
                        _audio.PlayReward();
                        ApiClient.ApplyToProgress(_progress, null, res.playerData);
                        RefreshOpenModal();
                        _frontPage.Refresh(_progress, IsDailyAvailable());
                        _gameplay.SyncExternalProgress();
                    },
                    _ =>
                    {
                        int idx = _progress.DailyStreak % DailyRewards.Length;
                        var reward = DailyRewards[idx];
                        _progress.Coins += reward.coins;
                        _progress.Hammers += reward.hammers;
                        _progress.DailyStreak = (_progress.DailyStreak + 1) % DailyRewards.Length;
                        _progress.LastDailyClaimDate = TodayIso();
                        _progress.Save();
                        RefreshOpenModal();
                        _frontPage.Refresh(_progress, IsDailyAvailable());
                    }
                );
            };

            _modals.OnBuyHammer += () => HandleShopConsumable("hammer");
            _modals.OnBuyRefresh += () => HandleShopConsumable("refresh_pack");

            _modals.OnSelectOrBuyTheme += (themeId, cost) =>
            {
                string apiId = GamePalette.ThemeToApiId(themeId);
                if (_progress.IsThemeUnlocked(themeId))
                    EquipRemoteItem("theme", apiId, () => _progress.ActiveTheme = themeId);
                else if (_progress.Coins >= cost)
                    BuyRemoteItem("theme", apiId);
            };

            _modals.OnSelectOrBuyNut += (nutId, cost) =>
            {
                string apiId = GamePalette.NutToApiId(nutId);
                if (_progress.IsNutUnlocked(nutId))
                    EquipRemoteItem("nut", apiId, () => _progress.EquippedNut = nutId);
                else if (_progress.Coins >= cost)
                    BuyRemoteItem("nut", apiId);
            };

            _modals.OnSelectOrBuyBolt += (boltId, cost) =>
            {
                string apiId = GamePalette.BoltToApiId(boltId);
                if (_progress.IsBoltUnlocked(boltId))
                    EquipRemoteItem("bolt", apiId, () => _progress.EquippedBolt = boltId);
                else if (_progress.Coins >= cost)
                    BuyRemoteItem("bolt", apiId);
            };

            _modals.OnTopupBundle += bundleId =>
            {
                if (!_progress.IsLoggedIn) return;
                _api.TopupCoins(
                    _progress.AuthToken,
                    bundleId,
                    res =>
                    {
                        _audio.PlayReward();
                        ApiClient.ApplyToProgress(_progress, null, res.playerData);
                        RefreshOpenModal();
                        _frontPage.Refresh(_progress, IsDailyAvailable());
                        _gameplay.SyncExternalProgress();
                    },
                    _ => { }
                );
            };

            _modals.OnResetProgress += () =>
            {
                _audio.PlayClick();
                if (_progress.IsLoggedIn)
                {
                    _api.ResetProgress(
                        _progress.AuthToken,
                        res =>
                        {
                            ApiClient.ApplyToProgress(_progress, null, res.playerData);
                            _modals.Hide();
                            _openModal = ModalKind.None;
                            _frontPage.Refresh(_progress, IsDailyAvailable());
                            _gameplay.SyncExternalProgress();
                        },
                        _ => { }
                    );
                }
                else
                {
                    _progress.ResetProgress();
                    _modals.Hide();
                    _openModal = ModalKind.None;
                    _frontPage.Refresh(_progress, IsDailyAvailable());
                    _gameplay.SyncExternalProgress();
                }
            };

            _modals.OnLogoutRequested += PerformLogout;
        }

        private void HandleShopConsumable(string itemId)
        {
            if (!_progress.IsLoggedIn) return;
            _api.PurchaseItem(
                _progress.AuthToken,
                "consumable",
                itemId,
                res =>
                {
                    _audio.PlayReward();
                    ApiClient.ApplyToProgress(_progress, null, res.playerData);
                    RefreshOpenModal();
                    _frontPage.Refresh(_progress, IsDailyAvailable());
                    _gameplay.SyncExternalProgress();
                },
                _ => { }
            );
        }

        private void BuyRemoteItem(string category, string apiId)
        {
            if (!_progress.IsLoggedIn) return;
            _api.PurchaseItem(
                _progress.AuthToken,
                category,
                apiId,
                res =>
                {
                    _audio.PlayReward();
                    ApiClient.ApplyToProgress(_progress, null, res.playerData);
                    RefreshOpenModal();
                    _frontPage.Refresh(_progress, IsDailyAvailable());
                    _gameplay.SyncExternalProgress();
                },
                _ => { }
            );
        }

        private void EquipRemoteItem(string category, string apiId, Action fallbackLocal)
        {
            if (!_progress.IsLoggedIn) return;
            _audio.PlayClick();
            _api.EquipItem(
                _progress.AuthToken,
                category,
                apiId,
                res =>
                {
                    ApiClient.ApplyToProgress(_progress, null, res.playerData);
                    RefreshOpenModal();
                    _gameplay.SyncExternalProgress();
                },
                _ =>
                {
                    fallbackLocal?.Invoke();
                    _progress.Save();
                    RefreshOpenModal();
                    _gameplay.SyncExternalProgress();
                }
            );
        }

        private void PerformLogout()
        {
            _audio.PlayClick();
            string token = _progress.AuthToken;
            if (!string.IsNullOrEmpty(token))
                _api.Logout(token);

            _progress.ClearSession();
            _openModal = ModalKind.None;
            _modals.Hide();
            _authProfile.HideProfile();
            _gameplay.gameObject.SetActive(false);
            _frontPage.gameObject.SetActive(false);
            _authProfile.ShowAuth(false);
        }

        private void ShowFrontPage()
        {
            _frontPage.gameObject.SetActive(true);
            _frontPage.Refresh(_progress, IsDailyAvailable());
        }

        private void OpenModal(ModalKind kind)
        {
            _audio.PlayClick();
            _openModal = kind;
            RefreshOpenModal();
        }

        private void RefreshOpenModal()
        {
            _modals.Show(_openModal, _progress, IsDailyAvailable());
        }

        private bool IsDailyAvailable()
        {
            return _progress.LastDailyClaimDate != TodayIso();
        }

        private static string TodayIso() => DateTime.UtcNow.ToString("yyyy-MM-dd");

        private static void EnsureCameraAndEventSystem()
        {
            if (Camera.main == null)
            {
                GameObject camGo = new GameObject("Main Camera", typeof(Camera));
                camGo.tag = "MainCamera";
                Camera cam = camGo.GetComponent<Camera>();
                cam.clearFlags = CameraClearFlags.SolidColor;
                cam.backgroundColor = GamePalette.BgDeep;
                cam.orthographic = true;
            }
            else
            {
                Camera.main.backgroundColor = GamePalette.BgDeep;
            }

#if UNITY_2023_1_OR_NEWER
            if (FindFirstObjectByType<EventSystem>() == null)
#else
            if (FindObjectOfType<EventSystem>() == null)
#endif
            {
                GameObject esGo = new GameObject("EventSystem", typeof(EventSystem), typeof(StandaloneInputModule));
                DontDestroyOnLoad(esGo);
            }
        }

        private static Canvas CreateResponsiveCanvas()
        {
            GameObject canvasGo = new GameObject("BlockBurstCanvas", typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
            Canvas canvas = canvasGo.GetComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.pixelPerfect = false;

            CanvasScaler scaler = canvasGo.GetComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1080f, 1920f);
            scaler.screenMatchMode = CanvasScaler.ScreenMatchMode.MatchWidthOrHeight;
            scaler.matchWidthOrHeight = 0.5f;
            return canvas;
        }
    }
}
