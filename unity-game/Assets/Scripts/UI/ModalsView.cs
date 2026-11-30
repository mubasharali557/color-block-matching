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
        Shop,
        Wallet
    }

    public sealed class ModalsView : MonoBehaviour
    {
        private GameObject _overlay;
        private Text _titleText;
        private Text _coinsText;
        private Transform _bodyRoot;
        private int _shopTab; // 0 = Boosters & Themes, 1 = Nuts & Bolts, 2 = Coin Wallet

        public event Action OnClosed;
        public event Action OnToggleSound;
        public event Action OnToggleHaptics;
        public event Action OnToggleGhost;
        public event Action OnClaimDaily;
        public event Action OnBuyHammer;
        public event Action OnBuyRefresh;
        public event Action<BoardThemeId, int> OnSelectOrBuyTheme;
        public event Action<NutId, int> OnSelectOrBuyNut;
        public event Action<BoltId, int> OnSelectOrBuyBolt;
        public event Action<string> OnTopupBundle;
        public event Action OnResetProgress;
        public event Action OnLogoutRequested;

        public void Build(Transform rootCanvas)
        {
            RectTransform overlayRt = UIBuilderHelper.CreateStretch("ModalOverlay", rootCanvas);
            _overlay = overlayRt.gameObject;

            Image dim = _overlay.AddComponent<Image>();
            dim.color = new Color(0.02f, 0.03f, 0.08f, 0.78f);

            RectTransform card = UIBuilderHelper.CreateRect("ModalCard", overlayRt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(880f, 1080f));
            Image cardBg = card.gameObject.AddComponent<Image>();
            cardBg.sprite = GamePalette.LoadSprite("Art/panel_board", new Vector4(36, 36, 36, 36));
            cardBg.type = Image.Type.Sliced;
            cardBg.color = GamePalette.Hex("#1F2C56");

            _titleText = UIBuilderHelper.CreateLabel("Title", card, "Settings", 44, Color.white, TextAnchor.MiddleLeft);
            _titleText.rectTransform.anchorMin = new Vector2(0f, 1f);
            _titleText.rectTransform.anchorMax = new Vector2(0f, 1f);
            _titleText.rectTransform.anchoredPosition = new Vector2(235f, -68f);
            _titleText.rectTransform.sizeDelta = new Vector2(400f, 70f);

            _coinsText = UIBuilderHelper.CreateLabel("Coins", card, "250 COINS", 30, GamePalette.AccentGold, TextAnchor.MiddleRight);
            _coinsText.rectTransform.anchorMin = new Vector2(1f, 1f);
            _coinsText.rectTransform.anchorMax = new Vector2(1f, 1f);
            _coinsText.rectTransform.anchoredPosition = new Vector2(-240f, -68f);
            _coinsText.rectTransform.sizeDelta = new Vector2(250f, 54f);

            Sprite slateSp = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));
            Button closeBtn = UIBuilderHelper.CreateButton("BtnClose", card, slateSp, Color.white, new Vector2(375f, 472f), new Vector2(76f, 76f));
            Text closeTxt = UIBuilderHelper.CreateLabel("X", closeBtn.GetComponent<RectTransform>(), "X", 34, Color.white);
            closeTxt.rectTransform.sizeDelta = new Vector2(60f, 60f);
            closeBtn.onClick.AddListener(() => { Hide(); OnClosed?.Invoke(); });

            _bodyRoot = UIBuilderHelper.CreateRect("Body", card, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, -50f), new Vector2(800f, 890f));
            _overlay.SetActive(false);
        }

        public void Show(ModalKind kind, PlayerProgressData progress, bool dailyAvailable)
        {
            if (kind == ModalKind.None)
            {
                Hide();
                return;
            }

            if (kind == ModalKind.Wallet) _shopTab = 2;
            else if (kind == ModalKind.Shop && _shopTab == 2) _shopTab = 0;

            _overlay.SetActive(true);
            _overlay.transform.SetAsLastSibling();
            _coinsText.text = $"{progress.Coins:N0} COINS";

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
            else if (kind == ModalKind.Shop || kind == ModalKind.Wallet)
            {
                _titleText.text = _shopTab == 2 ? "Coin Wallet" : "Power Shop";
                BuildShopAndWallet(progress, kind);
            }
        }

        public void Hide()
        {
            if (_overlay != null) _overlay.SetActive(false);
        }

        private void BuildSettings(PlayerProgressData p)
        {
            CreateRowButton($"{p.PlayerName} (@{p.Username})   •   LVL {p.Level}", new Vector2(0f, 340f), GamePalette.Hex("#151F42"), GamePalette.AccentGold, null, 82f);
            CreateRowButton($"Best Score: {p.HighScore:N0}   |   Coins: {p.Coins:N0}", new Vector2(0f, 240f), GamePalette.Hex("#151F42"), Color.white, null, 76f);
            CreateRowButton($"Sound Effects: {(p.SoundEnabled ? "ON" : "OFF")}", new Vector2(0f, 130f), p.SoundEnabled ? GamePalette.PlayGreen : GamePalette.Hex("#39466E"), Color.white, () => OnToggleSound?.Invoke(), 86f);
            CreateRowButton($"Impact Shake & Haptics: {(p.HapticsEnabled ? "ON" : "OFF")}", new Vector2(0f, 24f), p.HapticsEnabled ? GamePalette.PlayGreen : GamePalette.Hex("#39466E"), Color.white, () => OnToggleHaptics?.Invoke(), 86f);
            CreateRowButton($"Snap & Line Clear Preview: {(p.GhostPreview ? "ON" : "OFF")}", new Vector2(0f, -82f), p.GhostPreview ? GamePalette.PlayGreen : GamePalette.Hex("#39466E"), Color.white, () => OnToggleGhost?.Invoke(), 86f);
            CreateRowButton("Reset Score & Level", new Vector2(0f, -210f), GamePalette.Hex("#7D2C4D"), Color.white, () => OnResetProgress?.Invoke(), 86f);
            CreateRowButton("Log Out of Account", new Vector2(0f, -320f), GamePalette.Hex("#B82644"), Color.white, () => OnLogoutRequested?.Invoke(), 92f);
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
                CreateRowButton(prefix + labels[i], new Vector2(0f, 355f - i * 88f), bg, Color.white, null, 74f);
            }

            CreateRowButton(
                dailyAvailable ? "CLAIM DAILY REWARD!" : "ALREADY CLAIMED TODAY",
                new Vector2(0f, -340f),
                dailyAvailable ? GamePalette.PlayGreen : GamePalette.Hex("#424E70"),
                Color.white,
                dailyAvailable ? () => OnClaimDaily?.Invoke() : (Action)null,
                104f
            );
        }

        private void BuildShopAndWallet(PlayerProgressData p, ModalKind activeKind)
        {
            Sprite slateSp = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));
            string[] tabTitles = { "Themes & Items", "Nuts & Bolts", "Coin Wallet" };
            for (int i = 0; i < tabTitles.Length; i++)
            {
                int tabIndex = i;
                float x = -250f + i * 250f;
                Button tabBtn = UIBuilderHelper.CreateButton($"Tab_{i}", _bodyRoot, slateSp, _shopTab == i ? GamePalette.PlayGreen : GamePalette.Hex("#25345C"), new Vector2(x, 388f), new Vector2(236f, 68f));
                Text txt = UIBuilderHelper.CreateLabel("Txt", tabBtn.GetComponent<RectTransform>(), tabTitles[i], 24, Color.white);
                txt.rectTransform.sizeDelta = new Vector2(220f, 54f);
                tabBtn.onClick.AddListener(() =>
                {
                    _shopTab = tabIndex;
                    Show(tabIndex == 2 ? ModalKind.Wallet : ModalKind.Shop, p, false);
                });
            }

            if (_shopTab == 0)
            {
                CreateRowButton($"Hammer Smash (Owned: {p.Hammers})  —  100 Coins", new Vector2(0f, 275f), p.Coins >= 100 ? GamePalette.Hex("#274C96") : GamePalette.Hex("#232C4A"), Color.white, () => OnBuyHammer?.Invoke(), 86f);
                CreateRowButton($"Queue Refresh x2 (Owned: {p.Refreshes})  —  80 Coins", new Vector2(0f, 172f), p.Coins >= 80 ? GamePalette.Hex("#274C96") : GamePalette.Hex("#232C4A"), Color.white, () => OnBuyRefresh?.Invoke(), 86f);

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
                    CreateRowButton($"{t.title}  [{status}]", new Vector2(0f, 38f - i * 94f), bg, Color.white, () => OnSelectOrBuyTheme?.Invoke(t.id, t.cost), 80f);
                }
            }
            else if (_shopTab == 1)
            {
                (NutId id, string title, int cost)[] nuts =
                {
                    (NutId.SteelHex, "Steel Hex Nut", 0),
                    (NutId.GoldHex, "Gold Alloy Nut", 180),
                    (NutId.Titanium, "Titanium Blue Nut", 320),
                    (NutId.PlasmaNut, "Plasma Violet Nut", 480)
                };
                for (int i = 0; i < nuts.Length; i++)
                {
                    var n = nuts[i];
                    bool unlocked = p.IsNutUnlocked(n.id);
                    bool equipped = p.EquippedNut == n.id;
                    string status = equipped ? "EQUIPPED" : unlocked ? "EQUIP" : $"{n.cost} COINS";
                    CreateRowButton($"Nut: {n.title} [{status}]", new Vector2(0f, 290f - i * 78f), equipped ? GamePalette.PlayGreen : GamePalette.Hex("#1B284E"), GamePalette.GetNutColor(n.id), () => OnSelectOrBuyNut?.Invoke(n.id, n.cost), 68f);
                }

                (BoltId id, string title, int cost)[] bolts =
                {
                    (BoltId.ChromeBolt, "Chrome Stud Bolt", 0),
                    (BoltId.BrassBolt, "Brass Rivet Bolt", 180),
                    (BoltId.CyberBolt, "Cyber Glow Bolt", 320),
                    (BoltId.RubyBolt, "Ruby Core Bolt", 500)
                };
                for (int i = 0; i < bolts.Length; i++)
                {
                    var b = bolts[i];
                    bool unlocked = p.IsBoltUnlocked(b.id);
                    bool equipped = p.EquippedBolt == b.id;
                    string status = equipped ? "EQUIPPED" : unlocked ? "EQUIP" : $"{b.cost} COINS";
                    CreateRowButton($"Bolt: {b.title} [{status}]", new Vector2(0f, -55f - i * 78f), equipped ? GamePalette.PlayGreen : GamePalette.Hex("#1B284E"), GamePalette.GetBoltColor(b.id), () => OnSelectOrBuyBolt?.Invoke(b.id, b.cost), 68f);
                }
            }
            else
            {
                CreateRowButton($"Wallet Balance: {p.Coins:N0} COINS", new Vector2(0f, 275f), GamePalette.Hex("#121B3A"), GamePalette.AccentGold, null, 88f);
                CreateRowButton("Starter Pouch: +300 Coins  [FREE TOP-UP]", new Vector2(0f, 145f), GamePalette.Hex("#2157A8"), Color.white, () => OnTopupBundle?.Invoke("starter_pack"), 92f);
                CreateRowButton("Pro Vault: +800 Coins  [FREE TOP-UP]", new Vector2(0f, 35f), GamePalette.Hex("#284B9E"), Color.white, () => OnTopupBundle?.Invoke("pro_pack"), 92f);
                CreateRowButton("Legend Treasury: +2,000 Coins  [FREE TOP-UP]", new Vector2(0f, -75f), GamePalette.Hex("#8E49EC"), Color.white, () => OnTopupBundle?.Invoke("legend_pack"), 92f);
                CreateRowButton("All coins save directly to your player account.", new Vector2(0f, -210f), GamePalette.Hex("#151F42"), GamePalette.AccentCyan, null, 72f);
            }
        }

        private void CreateRowButton(string caption, Vector2 pos, Color bgColor, Color textColor, Action onClick, float height = 96f)
        {
            Sprite panel = GamePalette.GetFallbackRoundedSprite();
            Button btn = UIBuilderHelper.CreateButton("RowBtn", _bodyRoot, panel, bgColor, pos, new Vector2(760f, height));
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

            Text txt = UIBuilderHelper.CreateLabel("Txt", btn.GetComponent<RectTransform>(), caption, 27, textColor);
            txt.rectTransform.sizeDelta = new Vector2(720f, height - 10f);
        }
    }
}
