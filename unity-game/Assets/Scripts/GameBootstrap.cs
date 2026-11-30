using System;
using BlockBurst.Audio;
using BlockBurst.Core;
using BlockBurst.Gameplay;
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
        private FrontPageView _frontPage;
        private GameplayView _gameplay;
        private ModalsView _modals;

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

            EnsureCameraAndEventSystem();
            Canvas canvas = CreateResponsiveCanvas();

            _frontPage = gameObject.AddComponent<FrontPageView>();
            _frontPage.Build(canvas.transform);

            _gameplay = gameObject.AddComponent<GameplayView>();
            _gameplay.Build(canvas.transform, canvas, _progress, _audio);
            _gameplay.gameObject.SetActive(false);

            _modals = gameObject.AddComponent<ModalsView>();
            _modals.Build(canvas.transform);

            BindEvents();
            ShowFrontPage();
        }

        private void BindEvents()
        {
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

            _gameplay.OnExitHomeRequested += () =>
            {
                _gameplay.gameObject.SetActive(false);
                ShowFrontPage();
            };

            _gameplay.OnOpenShopRequested += () => OpenModal(ModalKind.Shop);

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
                _audio.PlayReward();
                int idx = _progress.DailyStreak % DailyRewards.Length;
                var reward = DailyRewards[idx];
                _progress.Coins += reward.coins;
                _progress.Hammers += reward.hammers;
                _progress.DailyStreak = (_progress.DailyStreak + 1) % DailyRewards.Length;
                _progress.LastDailyClaimDate = TodayIso();
                _progress.Save();
                RefreshOpenModal();
                _frontPage.Refresh(_progress, IsDailyAvailable());
            };

            _modals.OnBuyHammer += () =>
            {
                if (_progress.Coins < 100) return;
                _audio.PlayReward();
                _progress.Coins -= 100;
                _progress.Hammers += 1;
                _progress.Save();
                RefreshOpenModal();
                _gameplay.SyncExternalProgress();
            };

            _modals.OnBuyRefresh += () =>
            {
                if (_progress.Coins < 80) return;
                _audio.PlayReward();
                _progress.Coins -= 80;
                _progress.Refreshes += 2;
                _progress.Save();
                RefreshOpenModal();
                _gameplay.SyncExternalProgress();
            };

            _modals.OnSelectOrBuyTheme += (themeId, cost) =>
            {
                if (_progress.IsThemeUnlocked(themeId))
                {
                    _audio.PlayClick();
                    _progress.ActiveTheme = themeId;
                }
                else if (_progress.Coins >= cost)
                {
                    _audio.PlayReward();
                    _progress.Coins -= cost;
                    _progress.UnlockTheme(themeId);
                    _progress.ActiveTheme = themeId;
                }
                _progress.Save();
                RefreshOpenModal();
                _gameplay.SyncExternalProgress();
            };

            _modals.OnResetProgress += () =>
            {
                _audio.PlayClick();
                _progress.ResetProgress();
                _modals.Hide();
                _openModal = ModalKind.None;
                _frontPage.Refresh(_progress, IsDailyAvailable());
                _gameplay.SyncExternalProgress();
            };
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
