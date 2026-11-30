using System;
using BlockBurst.Core;
using UnityEngine;
using UnityEngine.UI;

namespace BlockBurst.UI
{
    public sealed class FrontPageView : MonoBehaviour
    {
        private Text _levelText;
        private Text _profileNameText;
        private Text _profileUserText;
        private Text _avatarInitText;
        private Image _avatarBg;
        private Text _walletCoinsText;
        private GameObject _dailyDot;
        private RectTransform _playButtonRect;

        public event Action OnPlayClicked;
        public event Action OnSettingsClicked;
        public event Action OnDailyClicked;
        public event Action OnShopClicked;
        public event Action OnProfileClicked;
        public event Action OnWalletClicked;

        public void Build(Transform rootCanvas)
        {
            RectTransform root = UIBuilderHelper.CreateStretch("FrontPageRoot", rootCanvas);

            // Nano Banana Front Page Midnight Grid Background
            UIBuilderHelper.CreateBackgroundCover("BgFrontpage", root, "Art/bg_frontpage");

            // Subtle vignette tint
            Image vignette = UIBuilderHelper.CreateImage(
                "Vignette",
                root,
                GamePalette.GetFallbackRoundedSprite(),
                new Color(0.02f, 0.04f, 0.10f, 0.25f)
            );
            vignette.rectTransform.anchorMin = Vector2.zero;
            vignette.rectTransform.anchorMax = Vector2.one;
            vignette.rectTransform.offsetMin = Vector2.zero;
            vignette.rectTransform.offsetMax = Vector2.zero;

            // Top Account Header: Profile Pill (Left) + Coin Wallet Pill (Right)
            Sprite pillSprite = GamePalette.GetFallbackRoundedSprite();
            Button profileBtn = UIBuilderHelper.CreateButton("BtnProfile", root, pillSprite, new Color(0.09f, 0.15f, 0.34f, 0.90f), Vector2.zero, new Vector2(440f, 102f));
            RectTransform profRt = profileBtn.GetComponent<RectTransform>();
            profRt.anchorMin = new Vector2(0f, 1f);
            profRt.anchorMax = new Vector2(0f, 1f);
            profRt.anchoredPosition = new Vector2(260f, -86f);
            profileBtn.onClick.AddListener(() => OnProfileClicked?.Invoke());

            _avatarBg = UIBuilderHelper.CreateImage("AvatarBg", profRt, pillSprite, GamePalette.Hex("#14B2FC"), Image.Type.Sliced);
            _avatarBg.rectTransform.anchoredPosition = new Vector2(-160f, 0f);
            _avatarBg.rectTransform.sizeDelta = new Vector2(76f, 76f);
            _avatarInitText = UIBuilderHelper.CreateLabel("TxtInit", _avatarBg.rectTransform, "PL", 30, Color.white);
            _avatarInitText.rectTransform.sizeDelta = new Vector2(70f, 66f);

            _profileNameText = UIBuilderHelper.CreateLabel("TxtProfName", profRt, "Player", 28, Color.white, TextAnchor.MiddleLeft);
            _profileNameText.rectTransform.anchoredPosition = new Vector2(45f, 17f);
            _profileNameText.rectTransform.sizeDelta = new Vector2(310f, 38f);

            _profileUserText = UIBuilderHelper.CreateLabel("TxtProfUser", profRt, "@player • PROFILE", 20, GamePalette.AccentCyan, TextAnchor.MiddleLeft);
            _profileUserText.rectTransform.anchoredPosition = new Vector2(45f, -19f);
            _profileUserText.rectTransform.sizeDelta = new Vector2(310f, 32f);

            Button walletBtn = UIBuilderHelper.CreateButton("BtnWallet", root, pillSprite, new Color(0.11f, 0.17f, 0.36f, 0.92f), Vector2.zero, new Vector2(310f, 96f));
            RectTransform wallRt = walletBtn.GetComponent<RectTransform>();
            wallRt.anchorMin = new Vector2(1f, 1f);
            wallRt.anchorMax = new Vector2(1f, 1f);
            wallRt.anchoredPosition = new Vector2(-195f, -86f);
            walletBtn.onClick.AddListener(() => OnWalletClicked?.Invoke());

            Image coinDot = UIBuilderHelper.CreateImage("CoinDot", wallRt, pillSprite, GamePalette.AccentGold, Image.Type.Sliced);
            coinDot.rectTransform.anchoredPosition = new Vector2(-106f, 0f);
            coinDot.rectTransform.sizeDelta = new Vector2(46f, 46f);
            Text coinC = UIBuilderHelper.CreateLabel("TxtC", coinDot.rectTransform, "C", 26, GamePalette.Hex("#472A00"));
            coinC.rectTransform.sizeDelta = new Vector2(40f, 40f);

            _walletCoinsText = UIBuilderHelper.CreateLabel("TxtCoins", wallRt, "250", 34, Color.white, TextAnchor.MiddleLeft);
            _walletCoinsText.rectTransform.anchoredPosition = new Vector2(10f, 0f);
            _walletCoinsText.rectTransform.sizeDelta = new Vector2(150f, 52f);

            Image plusBadge = UIBuilderHelper.CreateImage("PlusBadge", wallRt, pillSprite, GamePalette.PlayGreen, Image.Type.Sliced);
            plusBadge.rectTransform.anchoredPosition = new Vector2(114f, 0f);
            plusBadge.rectTransform.sizeDelta = new Vector2(44f, 44f);
            Text plusTxt = UIBuilderHelper.CreateLabel("TxtPlus", plusBadge.rectTransform, "+", 30, Color.white);
            plusTxt.rectTransform.sizeDelta = new Vector2(40f, 40f);

            // Floating glowing 3D block clusters matching reference image 2
            SpawnFloatingCluster(root, "ClusterTopLeftRed", BlockColor.Red, new Vector2(-415f, 360f), -32f, 0f, new[] { new Vector2Int(0,0), new Vector2Int(0,1), new Vector2Int(0,2) });
            SpawnFloatingCluster(root, "ClusterTopLeftBlue", BlockColor.Blue, new Vector2(-375f, 165f), 18f, 1.1f, new[] { new Vector2Int(0,0), new Vector2Int(0,1) });
            SpawnFloatingCluster(root, "ClusterTopRightGreen", BlockColor.Green, new Vector2(395f, 275f), 22f, 0.6f, new[] { new Vector2Int(1,0), new Vector2Int(0,1), new Vector2Int(1,1) });
            SpawnFloatingCluster(root, "ClusterTopRightYellow", BlockColor.Yellow, new Vector2(360f, 110f), -24f, 1.7f, new[] { new Vector2Int(0,0), new Vector2Int(0,1) });
            SpawnFloatingCluster(root, "ClusterBotLeftGreen", BlockColor.Green, new Vector2(-370f, -430f), -28f, 0.9f, new[] { new Vector2Int(0,0), new Vector2Int(0,1) });
            SpawnFloatingCluster(root, "ClusterBotRightOrange", BlockColor.Orange, new Vector2(380f, -420f), 24f, 1.5f, new[] { new Vector2Int(0,0), new Vector2Int(0,1) });

            // Top Hero Title: BLOCK / BURST! with flanking stars
            RectTransform heroBox = UIBuilderHelper.CreateRect("HeroTitle", root, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -270f), new Vector2(820f, 340f));

            Text blockWord = UIBuilderHelper.CreateLabel("TxtBlock", heroBox, "BLOCK", 136, GamePalette.AccentGold, TextAnchor.MiddleCenter);
            blockWord.rectTransform.anchoredPosition = new Vector2(0f, 65f);
            blockWord.rectTransform.sizeDelta = new Vector2(760f, 160f);

            Text burstWord = UIBuilderHelper.CreateLabel("TxtBurst", heroBox, "BURST!", 142, GamePalette.Hex("#38D6FF"), TextAnchor.MiddleCenter);
            burstWord.rectTransform.anchoredPosition = new Vector2(0f, -72f);
            burstWord.rectTransform.sizeDelta = new Vector2(780f, 170f);

            Sprite starSp = GamePalette.LoadSprite("Art/icon_star");
            Image starLeft = UIBuilderHelper.CreateImage("StarLeft", heroBox, starSp, Color.white);
            starLeft.rectTransform.anchoredPosition = new Vector2(-310f, 65f);
            starLeft.rectTransform.sizeDelta = new Vector2(92f, 92f);
            StartCoroutine(UIBuilderHelper.BobRoutine(starLeft.rectTransform, 6f, 2f, 0f, -12f));

            Image starRight = UIBuilderHelper.CreateImage("StarRight", heroBox, starSp, Color.white);
            starRight.rectTransform.anchoredPosition = new Vector2(310f, 75f);
            starRight.rectTransform.sizeDelta = new Vector2(96f, 96f);
            StartCoroutine(UIBuilderHelper.BobRoutine(starRight.rectTransform, 7f, 2.2f, 1f, 12f));

            // Center PLAY Button + Tucked LEVEL Pill
            Sprite playSprite = GamePalette.LoadSprite("Art/btn_play", new Vector4(48, 48, 48, 48));
            Button playBtn = UIBuilderHelper.CreateButton("BtnPlay", root, playSprite, Color.white, new Vector2(0f, -55f), new Vector2(540f, 290f));
            _playButtonRect = playBtn.GetComponent<RectTransform>();
            playBtn.onClick.AddListener(() => OnPlayClicked?.Invoke());

            Text playLabel = UIBuilderHelper.CreateLabel("TxtPlay", _playButtonRect, "PLAY", 96, Color.white, TextAnchor.MiddleCenter);
            playLabel.rectTransform.anchoredPosition = new Vector2(0f, 44f);
            playLabel.rectTransform.sizeDelta = new Vector2(460f, 110f);

            Text playArrow = UIBuilderHelper.CreateLabel("TxtPlayArrow", _playButtonRect, "\u25B6", 78, GamePalette.AccentGold, TextAnchor.MiddleCenter);
            playArrow.rectTransform.anchoredPosition = new Vector2(6f, -54f);
            playArrow.rectTransform.sizeDelta = new Vector2(120f, 100f);

            Image levelPill = UIBuilderHelper.CreateImage(
                "LevelPill",
                root,
                GamePalette.GetFallbackRoundedSprite(),
                new Color(0.08f, 0.13f, 0.28f, 0.88f),
                Image.Type.Sliced
            );
            levelPill.rectTransform.anchoredPosition = new Vector2(0f, -228f);
            levelPill.rectTransform.sizeDelta = new Vector2(240f, 62f);

            _levelText = UIBuilderHelper.CreateLabel("TxtLevel", levelPill.rectTransform, "LEVEL 1", 32, Color.white, TextAnchor.MiddleCenter);
            _levelText.rectTransform.sizeDelta = new Vector2(220f, 54f);

            // Bottom Frosted Dock: Settings | Daily | Shop
            RectTransform dock = UIBuilderHelper.CreateRect("BottomDock", root, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 130f), new Vector2(920f, 240f));
            Image dockBg = dock.gameObject.AddComponent<Image>();
            dockBg.sprite = GamePalette.GetFallbackRoundedSprite();
            dockBg.type = Image.Type.Sliced;
            dockBg.color = new Color(0.16f, 0.23f, 0.44f, 0.72f);

            CreateDockNavButton(dock, "BtnSettings", "Settings", GamePalette.Hex("#EE3E56"), "Art/icon_settings", new Vector2(-270f, 16f), () => OnSettingsClicked?.Invoke(), out _);
            CreateDockNavButton(dock, "BtnDaily", "Daily", GamePalette.Hex("#1A8CE8"), "Art/icon_daily", new Vector2(0f, 16f), () => OnDailyClicked?.Invoke(), out _dailyDot);
            CreateDockNavButton(dock, "BtnShop", "Shop", GamePalette.Hex("#8E49EC"), "Art/icon_shop", new Vector2(270f, 16f), () => OnShopClicked?.Invoke(), out _);
        }

        public void Refresh(PlayerProgressData progress, bool dailyAvailable)
        {
            if (_levelText != null) _levelText.text = $"LEVEL {progress.Level}";
            if (_dailyDot != null) _dailyDot.SetActive(dailyAvailable);
            if (_profileNameText != null) _profileNameText.text = progress.PlayerName;
            if (_profileUserText != null) _profileUserText.text = $"@{progress.Username} • LVL {progress.Level}";
            if (_avatarInitText != null) _avatarInitText.text = progress.GetInitials();
            if (_avatarBg != null) _avatarBg.color = GamePalette.GetAvatarColor(progress.AvatarId);
            if (_walletCoinsText != null) _walletCoinsText.text = progress.Coins.ToString("N0");
        }

        private void Update()
        {
            if (_playButtonRect != null && gameObject.activeInHierarchy)
            {
                float s = 1f + Mathf.Sin(Time.unscaledTime * 2.5f) * 0.022f;
                _playButtonRect.localScale = new Vector3(s, s, 1f);
            }
        }

        private void SpawnFloatingCluster(Transform parent, string name, BlockColor color, Vector2 pos, float rot, float phase, Vector2Int[] offsets)
        {
            RectTransform container = UIBuilderHelper.CreateRect(name, parent, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), pos, new Vector2(180f, 220f));
            Sprite sp = GamePalette.LoadSprite(GamePalette.GetBlockResourceName(color));
            const float cell = 72f;

            foreach (Vector2Int off in offsets)
            {
                Image img = UIBuilderHelper.CreateImage("Cell", container, sp, Color.white);
                img.rectTransform.anchoredPosition = new Vector2((off.x - 0.5f) * cell, (off.y - 0.5f) * cell);
                img.rectTransform.sizeDelta = new Vector2(cell - 2f, cell - 2f);
            }

            StartCoroutine(UIBuilderHelper.BobRoutine(container, 14f, 1.35f, phase, rot));
        }

        private void CreateDockNavButton(
            Transform dock,
            string name,
            string label,
            Color tileTint,
            string iconResourcePath,
            Vector2 pos,
            Action onClick,
            out GameObject badgeDot)
        {
            Sprite tileSprite = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));
            Button btn = UIBuilderHelper.CreateButton(name, dock, tileSprite, tileTint, pos, new Vector2(146f, 146f));
            btn.onClick.AddListener(() => onClick?.Invoke());

            RectTransform btnRt = btn.GetComponent<RectTransform>();
            Image iconImg = UIBuilderHelper.CreateImage("Icon", btnRt, GamePalette.LoadSprite(iconResourcePath), Color.white);
            iconImg.rectTransform.sizeDelta = new Vector2(106f, 106f);

            Text cap = UIBuilderHelper.CreateLabel("Caption", dock, label, 30, Color.white, TextAnchor.MiddleCenter);
            cap.rectTransform.anchoredPosition = pos + new Vector2(0f, -96f);
            cap.rectTransform.sizeDelta = new Vector2(180f, 44f);

            Image dot = UIBuilderHelper.CreateImage("Badge", btnRt, GamePalette.GetFallbackRoundedSprite(), GamePalette.PlayGreen);
            dot.rectTransform.anchoredPosition = new Vector2(56f, 56f);
            dot.rectTransform.sizeDelta = new Vector2(36f, 36f);
            Text dotTxt = UIBuilderHelper.CreateLabel("Txt", dot.rectTransform, "!", 22, Color.white);
            dotTxt.rectTransform.sizeDelta = new Vector2(32f, 32f);
            dot.gameObject.SetActive(false);
            badgeDot = dot.gameObject;
        }
    }
}
