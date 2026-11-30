using System;
using BlockBurst.Core;
using UnityEngine;
using UnityEngine.UI;

namespace BlockBurst.UI
{
    public enum ModalKind
    {
        None,
        Settings,
        Daily,
        Shop
    }

    public sealed class ModalsView : MonoBehaviour
    {
        private GameObject _overlay;
        private Text _titleText;
        private Text _coinsText;
        private Transform _bodyRoot;

        public event Action OnClosed;
        public event Action OnToggleSound;
        public event Action OnToggleHaptics;
        public event Action OnToggleGhost;
        public event Action OnClaimDaily;
        public event Action OnBuyHammer;
        public event Action OnBuyRefresh;
        public event Action<BoardThemeId, int> OnSelectOrBuyTheme;
        public event Action OnResetProgress;

        public void Build(Transform rootCanvas)
        {
            RectTransform overlayRt = UIBuilderHelper.CreateStretch("ModalOverlay", rootCanvas);
            _overlay = overlayRt.gameObject;

            Image dim = _overlay.AddComponent<Image>();
            dim.color = new Color(0.02f, 0.03f, 0.08f, 0.78f);

            RectTransform card = UIBuilderHelper.CreateRect("ModalCard", overlayRt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(860f, 980f));
            Image cardBg = card.gameObject.AddComponent<Image>();
            cardBg.sprite = GamePalette.LoadSprite("Art/panel_board", new Vector4(36, 36, 36, 36));
            cardBg.type = Image.Type.Sliced;
            cardBg.color = GamePalette.Hex("#1F2C56");

            // Header
            _titleText = UIBuilderHelper.CreateLabel("Title", card, "Settings", 46, Color.white, TextAnchor.MiddleLeft);
            _titleText.rectTransform.anchorMin = new Vector2(0f, 1f);
            _titleText.rectTransform.anchorMax = new Vector2(0f, 1f);
            _titleText.rectTransform.anchoredPosition = new Vector2(230f, -68f);
            _titleText.rectTransform.sizeDelta = new Vector2(400f, 70f);

            _coinsText = UIBuilderHelper.CreateLabel("Coins", card, "250 COINS", 30, GamePalette.AccentGold, TextAnchor.MiddleRight);
            _coinsText.rectTransform.anchorMin = new Vector2(1f, 1f);
            _coinsText.rectTransform.anchorMax = new Vector2(1f, 1f);
            _coinsText.rectTransform.anchoredPosition = new Vector2(-235f, -68f);
            _coinsText.rectTransform.sizeDelta = new Vector2(240f, 54f);

            Sprite slateSp = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));
            Button closeBtn = UIBuilderHelper.CreateButton("BtnClose", card, slateSp, Color.white, new Vector2(365f, 422f), new Vector2(76f, 76f));
            Text closeTxt = UIBuilderHelper.CreateLabel("X", closeBtn.GetComponent<RectTransform>(), "X", 34, Color.white);
            closeTxt.rectTransform.sizeDelta = new Vector2(60f, 60f);
            closeBtn.onClick.AddListener(() => { Hide(); OnClosed?.Invoke(); });

            _bodyRoot = UIBuilderHelper.CreateRect("Body", card, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, -45f), new Vector2(780f, 790f));
            _overlay.SetActive(false);
        }

        public void Show(ModalKind kind, PlayerProgressData progress, bool dailyAvailable)
        {
            if (kind == ModalKind.None)
            {
                Hide();
                return;
            }

            _overlay.SetActive(true);
            _overlay.transform.SetAsLastSibling();
            _coinsText.text = $"{progress.Coins} COINS";

            for (int i = _bodyRoot.childCount - 1; i >= 0; i--)
                Destroy(_bodyRoot.GetChild(i).gameObject);

            if (kind == ModalKind.Settings)
            {
                _titleText.text = "Settings";
                BuildSettings(progress);
            }
            else if (kind == ModalKind.Daily)
            {
                _titleText.text = "Daily Rewards";
                BuildDaily(progress, dailyAvailable);
            }
            else if (kind == ModalKind.Shop)
            {
                _titleText.text = "Power Shop";
                BuildShop(progress);
            }
        }

        public void Hide()
        {
            if (_overlay != null) _overlay.SetActive(false);
        }

        private void BuildSettings(PlayerProgressData p)
        {
            CreateRowButton($"Best Score: {p.HighScore:N0}   |   Level {p.Level}", new Vector2(0f, 300f), GamePalette.Hex("#151F42"), GamePalette.AccentGold, null);
            CreateRowButton($"Sound Effects: {(p.SoundEnabled ? "ON" : "OFF")}", new Vector2(0f, 170f), p.SoundEnabled ? GamePalette.PlayGreen : GamePalette.Hex("#39466E"), Color.white, () => OnToggleSound?.Invoke());
            CreateRowButton($"Impact Shake & Haptics: {(p.HapticsEnabled ? "ON" : "OFF")}", new Vector2(0f, 45f), p.HapticsEnabled ? GamePalette.PlayGreen : GamePalette.Hex("#39466E"), Color.white, () => OnToggleHaptics?.Invoke());
            CreateRowButton($"Snap & Line Clear Preview: {(p.GhostPreview ? "ON" : "OFF")}", new Vector2(0f, -80f), p.GhostPreview ? GamePalette.PlayGreen : GamePalette.Hex("#39466E"), Color.white, () => OnToggleGhost?.Invoke());
            CreateRowButton("Reset Saved Progress", new Vector2(0f, -240f), GamePalette.Hex("#B82644"), Color.white, () => OnResetProgress?.Invoke());
        }

        private void BuildDaily(PlayerProgressData p, bool dailyAvailable)
        {
            string[] labels =
            {
                "Day 1: 100 Coins",
                "Day 2: 150 + 1 Hammer",
                "Day 3: 220 Coins",
                "Day 4: 250 + 1 Hammer",
                "Day 5: 350 Coins",
                "Day 6: 400 + 2 Hammers",
                "Day 7: 750 + 3 Hammers!"
            };

            for (int i = 0; i < labels.Length; i++)
            {
                bool claimed = i < p.DailyStreak;
                bool current = i == p.DailyStreak && dailyAvailable;
                Color bg = current ? GamePalette.Hex("#266ED6") : claimed ? GamePalette.Hex("#1A543E") : GamePalette.Hex("#151F42");
                string prefix = claimed ? "[CLAIMED] " : current ? "[READY] " : "";
                CreateRowButton(prefix + labels[i], new Vector2(0f, 315f - i * 82f), bg, Color.white, null, 68f);
            }

            CreateRowButton(
                dailyAvailable ? "CLAIM DAILY REWARD!" : "ALREADY CLAIMED TODAY",
                new Vector2(0f, -310f),
                dailyAvailable ? GamePalette.PlayGreen : GamePalette.Hex("#424E70"),
                Color.white,
                dailyAvailable ? () => OnClaimDaily?.Invoke() : (Action)null,
                100f
            );
        }

        private void BuildShop(PlayerProgressData p)
        {
            CreateRowButton($"Hammer Smash (Owned: {p.Hammers})  —  100 Coins", new Vector2(0f, 290f), p.Coins >= 100 ? GamePalette.Hex("#274C96") : GamePalette.Hex("#232C4A"), Color.white, () => OnBuyHammer?.Invoke());
            CreateRowButton($"Tray Refresh x2 (Owned: {p.Refreshes})  —  80 Coins", new Vector2(0f, 165f), p.Coins >= 80 ? GamePalette.Hex("#274C96") : GamePalette.Hex("#232C4A"), Color.white, () => OnBuyRefresh?.Invoke());

            (BoardThemeId id, string title, int cost)[] themes =
            {
                (BoardThemeId.Sapphire, "Midnight Sapphire", 0),
                (BoardThemeId.Cosmic, "Cosmic Amethyst", 250),
                (BoardThemeId.Emerald, "Emerald Prism", 400),
                (BoardThemeId.Solar, "Solar Gold", 600)
            };

            for (int i = 0; i < themes.Length; i++)
            {
                var t = themes[i];
                bool unlocked = p.IsThemeUnlocked(t.id);
                bool equipped = p.ActiveTheme == t.id;
                string status = equipped ? "EQUIPPED" : unlocked ? "EQUIP" : $"{t.cost} COINS";
                Color bg = equipped ? GamePalette.PlayGreen : GamePalette.Hex("#1B284E");
                CreateRowButton($"{t.title}  [{status}]", new Vector2(0f, 15f - i * 96f), bg, Color.white, () => OnSelectOrBuyTheme?.Invoke(t.id, t.cost), 80f);
            }
        }

        private void CreateRowButton(string caption, Vector2 pos, Color bgColor, Color textColor, Action onClick, float height = 96f)
        {
            Sprite panel = GamePalette.GetFallbackRoundedSprite();
            Button btn = UIBuilderHelper.CreateButton("RowBtn", _bodyRoot, panel, bgColor, pos, new Vector2(740f, height));
            if (onClick != null)
            {
                btn.onClick.AddListener(() => onClick());
            }
            else
            {
                ColorBlock cb = btn.colors;
                cb.disabledColor = Color.white;
                btn.colors = cb;
                btn.interactable = false;
            }

            Text txt = UIBuilderHelper.CreateLabel("Txt", btn.GetComponent<RectTransform>(), caption, 30, textColor);
            txt.rectTransform.sizeDelta = new Vector2(700f, height - 12f);
        }
    }
}
