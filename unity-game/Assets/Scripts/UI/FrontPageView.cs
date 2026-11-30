using System;
using BlockBurst.Core;
using UnityEngine;
using UnityEngine.UI;

namespace BlockBurst.UI
{
    public sealed class FrontPageView : MonoBehaviour
    {
        private Text _levelText;
        private GameObject _dailyDot;
        private RectTransform _playButtonRect;

        public event Action OnPlayClicked;
        public event Action OnSettingsClicked;
        public event Action OnDailyClicked;
        public event Action OnShopClicked;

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
