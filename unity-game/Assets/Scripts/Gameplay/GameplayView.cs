using System;
using System.Collections;
using System.Collections.Generic;
using BlockBurst.Audio;
using BlockBurst.Core;
using BlockBurst.FX;
using BlockBurst.UI;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace BlockBurst.Gameplay
{
    public sealed class HoldableButton : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        public event Action OnPressed;
        public event Action OnReleased;

        public void OnPointerDown(PointerEventData eventData) => OnPressed?.Invoke();
        public void OnPointerUp(PointerEventData eventData) => OnReleased?.Invoke();
        public void OnPointerExit(PointerEventData eventData) => OnReleased?.Invoke();
    }

    public sealed class GameplayView : MonoBehaviour
    {
        private readonly BoardModel _model = new BoardModel();
        private PieceData[] _queue = new PieceData[3];
        private readonly PieceTraySlot[] _queueSlots = new PieceTraySlot[3];

        private readonly Image[,] _cellBackgrounds = new Image[BoardModel.Size, BoardModel.Size];
        private readonly Image[,] _cellBlocks = new Image[BoardModel.Size, BoardModel.Size];

        private PlayerProgressData _progress;
        private ProceduralAudio _audio;
        private ParticleBurstFX _particles;

        private RectTransform _boardFrameRect;
        private RectTransform _gridRect;
        private Image _boardFrameImg;
        private RectTransform _fallingLayer;
        private RectTransform _fallingPieceRt;
        private RectTransform _fxLayer;

        private Text _scoreText;
        private Text _highScoreText;
        private Text _coinsText;
        private Text _profNameText;
        private Text _profInitText;
        private Image _profAvatarImg;
        private Text _levelText;
        private Image _xpFillImg;
        private Text _speedPillText;
        private Text _hammerBadgeText;
        private Text _refreshBadgeText;
        private Image _hammerBtnImg;
        private readonly Image[] _cornerNuts = new Image[4];
        private readonly Image[] _cornerBolts = new Image[4];

        private GameObject _pauseOverlay;
        private GameObject _gameOverOverlay;
        private Text _gameOverScoreTxt;
        private Text _gameOverHighTxt;
        private GameObject _newHighBadge;

        private PieceData _activePiece;
        private int _activeRow;
        private int _activeCol;
        private float _subRow;
        private float _lockElapsed;
        private int _lockResets;
        private bool _softDropping;
        private bool _isResolvingLines;

        private int _score;
        private int _combo;
        private int _freeRefreshLeft = 1;
        private bool _hammerMode;
        private bool _paused;
        private bool _gameOver;
        private bool _newHighScore;

        private float _holdDirRepeatTimer;
        private int _holdDir;

        private readonly List<int> _previewRows = new List<int>();
        private readonly List<int> _previewCols = new List<int>();
        private readonly Dictionary<int, int> _cascadeOffsets = new Dictionary<int, int>();

        public event Action OnExitHomeRequested;
        public event Action OnOpenShopRequested;
        public event Action OnOpenWalletRequested;
        public event Action OnOpenProfileRequested;
        public event Action<int, int, int, int, int, int, bool> OnProgressDelta;
        public event Action<string, Action> OnInlineConsumableRequested;

        public void Build(Transform rootCanvas, Canvas canvas, PlayerProgressData progress, ProceduralAudio audio)
        {
            _progress = progress;
            _audio = audio;

            RectTransform root = UIBuilderHelper.CreateStretch("GameplayRoot", rootCanvas);
            UIBuilderHelper.CreateBackgroundCover("BgGameplay", root, "Art/bg_gameplay");

            Image scrim = UIBuilderHelper.CreateImage("Scrim", root, GamePalette.GetFallbackRoundedSprite(), new Color(0.02f, 0.04f, 0.10f, 0.44f));
            scrim.rectTransform.anchorMin = Vector2.zero;
            scrim.rectTransform.anchorMax = Vector2.one;
            scrim.rectTransform.offsetMin = Vector2.zero;
            scrim.rectTransform.offsetMax = Vector2.zero;

            BuildHud(root);
            BuildBoard(root);
            BuildControlPad(root);
            BuildQueueAndActions(root);
            BuildOverlays(root);
        }

        public void StartNewRun()
        {
            StopAllCoroutines();
            _model.ClearBoard();
            _score = 0;
            _combo = 0;
            _freeRefreshLeft = 1;
            _hammerMode = false;
            _paused = false;
            _gameOver = false;
            _newHighScore = false;
            _isResolvingLines = false;
            _softDropping = false;
            _holdDir = 0;

            _queue = _model.GenerateQueue(_progress.Level);
            _pauseOverlay.SetActive(false);
            _gameOverOverlay.SetActive(false);

            SyncExternalProgress();
            LayoutRebuilder.ForceRebuildLayoutImmediate(_gridRect);
            SpawnNextPiece();
            RefreshHud();
        }

        public void SyncExternalProgress()
        {
            RefreshHud();
            if (_boardFrameImg != null)
                _boardFrameImg.color = GamePalette.GetThemeFrameTint(_progress.ActiveTheme);

            Color nutCol = GamePalette.GetNutColor(_progress.EquippedNut);
            Color boltCol = GamePalette.GetBoltColor(_progress.EquippedBolt);
            for (int i = 0; i < 4; i++)
            {
                if (_cornerNuts[i] != null) _cornerNuts[i].color = nutCol;
                if (_cornerBolts[i] != null) _cornerBolts[i].color = boltCol;
            }
        }

        private void BuildHud(Transform root)
        {
            Sprite pillSp = GamePalette.GetFallbackRoundedSprite();
            Sprite slateSp = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));

            // Top Account Bar: Profile Pill (Left) + Coin Wallet Pill (Right)
            RectTransform acctBar = UIBuilderHelper.CreateRect("AccountHud", root, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -54f), new Vector2(960f, 68f));

            Button profBtn = UIBuilderHelper.CreateButton("BtnProfHud", acctBar, pillSp, new Color(0.09f, 0.14f, 0.32f, 0.90f), new Vector2(-285f, 0f), new Vector2(360f, 64f));
            profBtn.onClick.AddListener(() => { _audio.PlayClick(); OnOpenProfileRequested?.Invoke(); });
            _profAvatarImg = UIBuilderHelper.CreateImage("Avatar", profBtn.GetComponent<RectTransform>(), pillSp, GamePalette.Hex("#14B2FC"), Image.Type.Sliced);
            _profAvatarImg.rectTransform.anchoredPosition = new Vector2(-142f, 0f);
            _profAvatarImg.rectTransform.sizeDelta = new Vector2(48f, 48f);
            _profInitText = UIBuilderHelper.CreateLabel("TxtInit", _profAvatarImg.rectTransform, "PL", 20, Color.white);
            _profInitText.rectTransform.sizeDelta = new Vector2(44f, 44f);
            _profNameText = UIBuilderHelper.CreateLabel("TxtName", profBtn.GetComponent<RectTransform>(), "Player", 24, Color.white, TextAnchor.MiddleLeft);
            _profNameText.rectTransform.anchoredPosition = new Vector2(28f, 0f);
            _profNameText.rectTransform.sizeDelta = new Vector2(260f, 44f);

            Button coinsBtn = UIBuilderHelper.CreateButton("CoinsBtn", acctBar, pillSp, new Color(0.11f, 0.17f, 0.36f, 0.92f), new Vector2(315f, 0f), new Vector2(300f, 64f));
            coinsBtn.onClick.AddListener(() => { _audio.PlayClick(); OnOpenWalletRequested?.Invoke(); });
            Image coinDot = UIBuilderHelper.CreateImage("CoinDot", coinsBtn.GetComponent<RectTransform>(), pillSp, GamePalette.AccentGold, Image.Type.Sliced);
            coinDot.rectTransform.anchoredPosition = new Vector2(-114f, 0f);
            coinDot.rectTransform.sizeDelta = new Vector2(34f, 34f);
            Text coinC = UIBuilderHelper.CreateLabel("TxtC", coinDot.rectTransform, "C", 20, GamePalette.Hex("#472A00"));
            coinC.rectTransform.sizeDelta = new Vector2(30f, 30f);
            _coinsText = UIBuilderHelper.CreateLabel("TxtCoins", coinsBtn.GetComponent<RectTransform>(), "250", 28, GamePalette.AccentGold, TextAnchor.MiddleLeft);
            _coinsText.rectTransform.anchoredPosition = new Vector2(4f, 0f);
            _coinsText.rectTransform.sizeDelta = new Vector2(150f, 48f);
            Image plusBadge = UIBuilderHelper.CreateImage("Plus", coinsBtn.GetComponent<RectTransform>(), pillSp, GamePalette.PlayGreen, Image.Type.Sliced);
            plusBadge.rectTransform.anchoredPosition = new Vector2(114f, 0f);
            plusBadge.rectTransform.sizeDelta = new Vector2(36f, 36f);
            Text plusTxt = UIBuilderHelper.CreateLabel("TxtPlus", plusBadge.rectTransform, "+", 26, Color.white);
            plusTxt.rectTransform.sizeDelta = new Vector2(32f, 32f);

            // Score + High Score + Pause Row
            RectTransform hud = UIBuilderHelper.CreateRect("TopHud", root, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -146f), new Vector2(960f, 120f));

            Text scoreLbl = UIBuilderHelper.CreateLabel("LblScore", hud, "SCORE", 24, Color.white, TextAnchor.MiddleLeft);
            scoreLbl.rectTransform.anchoredPosition = new Vector2(-360f, 32f);
            scoreLbl.rectTransform.sizeDelta = new Vector2(220f, 40f);

            _scoreText = UIBuilderHelper.CreateLabel("TxtScore", hud, "0", 60, Color.white, TextAnchor.MiddleLeft);
            _scoreText.rectTransform.anchoredPosition = new Vector2(-335f, -18f);
            _scoreText.rectTransform.sizeDelta = new Vector2(270f, 76f);

            Text highLbl = UIBuilderHelper.CreateLabel("LblHigh", hud, "HIGH SCORE", 24, GamePalette.AccentGold, TextAnchor.MiddleLeft);
            highLbl.rectTransform.anchoredPosition = new Vector2(20f, 32f);
            highLbl.rectTransform.sizeDelta = new Vector2(260f, 40f);

            _highScoreText = UIBuilderHelper.CreateLabel("TxtHigh", hud, "0", 46, GamePalette.AccentGold, TextAnchor.MiddleLeft);
            _highScoreText.rectTransform.anchoredPosition = new Vector2(20f, -16f);
            _highScoreText.rectTransform.sizeDelta = new Vector2(260f, 60f);

            Image crown = UIBuilderHelper.CreateImage("CrownIcon", hud, GamePalette.LoadSprite("Art/icon_crown"), Color.white);
            crown.rectTransform.anchoredPosition = new Vector2(225f, 6f);
            crown.rectTransform.sizeDelta = new Vector2(76f, 76f);

            Button pauseBtn = UIBuilderHelper.CreateButton("BtnPause", hud, slateSp, Color.white, new Vector2(425f, 6f), new Vector2(88f, 88f));
            pauseBtn.onClick.AddListener(() => { _audio.PlayClick(); _paused = true; _pauseOverlay.SetActive(true); });
            Text pauseTxt = UIBuilderHelper.CreateLabel("TxtPause", pauseBtn.GetComponent<RectTransform>(), "| |", 34, Color.white);
            pauseTxt.rectTransform.sizeDelta = new Vector2(70f, 60f);

            RectTransform barRow = UIBuilderHelper.CreateRect("LevelBarRow", root, new Vector2(0.5f, 1f), new Vector2(0.5f, 1f), new Vector2(0f, -242f), new Vector2(900f, 46f));
            _levelText = UIBuilderHelper.CreateLabel("TxtLvl", barRow, "LVL 1", 24, GamePalette.AccentCyan, TextAnchor.MiddleLeft);
            _levelText.rectTransform.anchoredPosition = new Vector2(-380f, 0f);
            _levelText.rectTransform.sizeDelta = new Vector2(130f, 40f);

            Image xpTrack = UIBuilderHelper.CreateImage("XpTrack", barRow, GamePalette.GetFallbackRoundedSprite(), new Color(0.08f, 0.12f, 0.26f, 0.9f), Image.Type.Sliced);
            xpTrack.rectTransform.anchoredPosition = new Vector2(-70f, 0f);
            xpTrack.rectTransform.sizeDelta = new Vector2(430f, 20f);

            _xpFillImg = UIBuilderHelper.CreateImage("XpFill", xpTrack.rectTransform, GamePalette.GetFallbackRoundedSprite(), GamePalette.AccentCyan, Image.Type.Filled);
            _xpFillImg.fillMethod = Image.FillMethod.Horizontal;
            _xpFillImg.fillAmount = 0f;
            _xpFillImg.rectTransform.anchorMin = Vector2.zero;
            _xpFillImg.rectTransform.anchorMax = Vector2.one;
            _xpFillImg.rectTransform.offsetMin = Vector2.zero;
            _xpFillImg.rectTransform.offsetMax = Vector2.zero;

            _speedPillText = UIBuilderHelper.CreateLabel("SpeedPill", barRow, "1.0x SPD", 22, GamePalette.AccentGold, TextAnchor.MiddleRight);
            _speedPillText.rectTransform.anchoredPosition = new Vector2(290f, 0f);
            _speedPillText.rectTransform.sizeDelta = new Vector2(280f, 40f);
        }

        private void BuildBoard(Transform root)
        {
            const float boardOuterSize = 860f;
            _boardFrameRect = UIBuilderHelper.CreateRect("BoardFrame", root, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, 115f), new Vector2(boardOuterSize, boardOuterSize));
            _boardFrameImg = _boardFrameRect.gameObject.AddComponent<Image>();
            _boardFrameImg.sprite = GamePalette.LoadSprite("Art/panel_board", new Vector4(36, 36, 36, 36));
            _boardFrameImg.type = Image.Type.Sliced;
            _boardFrameImg.color = GamePalette.GetThemeFrameTint(_progress.ActiveTheme);

            _gridRect = UIBuilderHelper.CreateStretch("GridInner", _boardFrameRect, 22f, 22f, 22f, 22f);
            Image innerBg = _gridRect.gameObject.AddComponent<Image>();
            innerBg.sprite = GamePalette.GetFallbackRoundedSprite();
            innerBg.type = Image.Type.Sliced;
            innerBg.color = GamePalette.BoardInner;

            GridLayoutGroup grid = _gridRect.gameObject.AddComponent<GridLayoutGroup>();
            float cellDim = (boardOuterSize - 44f - 7f * 6f - 16f) / BoardModel.Size;
            grid.cellSize = new Vector2(cellDim, cellDim);
            grid.spacing = new Vector2(6f, 6f);
            grid.padding = new RectOffset(8, 8, 8, 8);
            grid.constraint = GridLayoutGroup.Constraint.FixedColumnCount;
            grid.constraintCount = BoardModel.Size;

            for (int r = 0; r < BoardModel.Size; r++)
            {
                for (int c = 0; c < BoardModel.Size; c++)
                {
                    int row = r;
                    int col = c;
                    GameObject cellGo = new GameObject($"Cell_{r}_{c}", typeof(RectTransform), typeof(Image), typeof(Button));
                    cellGo.transform.SetParent(_gridRect, false);

                    Image bgImg = cellGo.GetComponent<Image>();
                    bgImg.sprite = GamePalette.GetFallbackRoundedSprite();
                    bgImg.type = Image.Type.Sliced;
                    bgImg.color = GamePalette.BoardCellEmpty;
                    _cellBackgrounds[r, c] = bgImg;

                    Button cellBtn = cellGo.GetComponent<Button>();
                    cellBtn.transition = Selectable.Transition.None;
                    cellBtn.onClick.AddListener(() => OnCellClicked(row, col));

                    Image blockImg = UIBuilderHelper.CreateImage("Block", cellGo.transform, null, Color.white);
                    blockImg.rectTransform.anchorMin = Vector2.zero;
                    blockImg.rectTransform.anchorMax = Vector2.one;
                    blockImg.rectTransform.offsetMin = Vector2.zero;
                    blockImg.rectTransform.offsetMax = Vector2.zero;
                    blockImg.gameObject.SetActive(false);
                    _cellBlocks[r, c] = blockImg;
                }
            }

            _fallingLayer = UIBuilderHelper.CreateStretch("FallingLayer", _gridRect);
            _fxLayer = UIBuilderHelper.CreateStretch("FxLayer", _gridRect);
            _particles = gameObject.AddComponent<ParticleBurstFX>();
            _particles.Initialize(_fxLayer);

            // Corner Nut & Bolt Hardware Accents synced to equipped gear
            Vector2[] cornerOffsets =
            {
                new Vector2(-412f, 412f),
                new Vector2(412f, 412f),
                new Vector2(-412f, -412f),
                new Vector2(412f, -412f)
            };
            Sprite nutSp = GamePalette.GetFallbackRoundedSprite();
            for (int i = 0; i < 4; i++)
            {
                Image nut = UIBuilderHelper.CreateImage($"CornerNut_{i}", _boardFrameRect, nutSp, GamePalette.GetNutColor(_progress.EquippedNut), Image.Type.Sliced);
                nut.rectTransform.anchoredPosition = cornerOffsets[i];
                nut.rectTransform.sizeDelta = new Vector2(22f, 22f);
                nut.rectTransform.localRotation = Quaternion.Euler(0f, 0f, 45f);
                _cornerNuts[i] = nut;

                Image bolt = UIBuilderHelper.CreateImage($"CornerBolt_{i}", nut.rectTransform, nutSp, GamePalette.GetBoltColor(_progress.EquippedBolt), Image.Type.Sliced);
                bolt.rectTransform.anchoredPosition = Vector2.zero;
                bolt.rectTransform.sizeDelta = new Vector2(10f, 10f);
                _cornerBolts[i] = bolt;
            }
        }

        private void BuildControlPad(Transform root)
        {
            RectTransform pad = UIBuilderHelper.CreateRect("ControlPad", root, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 365f), new Vector2(860f, 96f));
            Sprite slateSp = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));
            Sprite playSp = GamePalette.LoadSprite("Art/btn_play", new Vector4(36, 36, 36, 36));

            // Left
            Button leftBtn = UIBuilderHelper.CreateButton("BtnLeft", pad, slateSp, Color.white, new Vector2(-344f, 0f), new Vector2(156f, 88f));
            UIBuilderHelper.CreateLabel("Txt", leftBtn.GetComponent<RectTransform>(), "\u25C0", 38, Color.white);
            HoldableButton leftHold = leftBtn.gameObject.AddComponent<HoldableButton>();
            leftHold.OnPressed += () => { _holdDir = -1; _holdDirRepeatTimer = 0.2f; MoveHorizontal(-1); };
            leftHold.OnReleased += () => { if (_holdDir == -1) _holdDir = 0; };

            // Rotate
            Button rotBtn = UIBuilderHelper.CreateButton("BtnRotate", pad, slateSp, Color.white, new Vector2(-172f, 0f), new Vector2(156f, 88f));
            UIBuilderHelper.CreateLabel("Txt", rotBtn.GetComponent<RectTransform>(), "ROT", 28, GamePalette.AccentCyan);
            rotBtn.onClick.AddListener(RotateActive);

            // Soft Drop
            Button downBtn = UIBuilderHelper.CreateButton("BtnDown", pad, slateSp, Color.white, new Vector2(0f, 0f), new Vector2(156f, 88f));
            UIBuilderHelper.CreateLabel("Txt", downBtn.GetComponent<RectTransform>(), "\u25BC", 38, Color.white);
            HoldableButton downHold = downBtn.gameObject.AddComponent<HoldableButton>();
            downHold.OnPressed += () => _softDropping = true;
            downHold.OnReleased += () => _softDropping = false;

            // Hard Drop
            Button dropBtn = UIBuilderHelper.CreateButton("BtnHardDrop", pad, playSp, Color.white, new Vector2(172f, 0f), new Vector2(156f, 88f));
            UIBuilderHelper.CreateLabel("Txt", dropBtn.GetComponent<RectTransform>(), "DROP", 28, Color.white);
            dropBtn.onClick.AddListener(HardDrop);

            // Right
            Button rightBtn = UIBuilderHelper.CreateButton("BtnRight", pad, slateSp, Color.white, new Vector2(344f, 0f), new Vector2(156f, 88f));
            UIBuilderHelper.CreateLabel("Txt", rightBtn.GetComponent<RectTransform>(), "\u25B6", 38, Color.white);
            HoldableButton rightHold = rightBtn.gameObject.AddComponent<HoldableButton>();
            rightHold.OnPressed += () => { _holdDir = 1; _holdDirRepeatTimer = 0.2f; MoveHorizontal(1); };
            rightHold.OnReleased += () => { if (_holdDir == 1) _holdDir = 0; };
        }

        private void BuildQueueAndActions(Transform root)
        {
            RectTransform bottomRow = UIBuilderHelper.CreateRect("BottomControls", root, new Vector2(0.5f, 0f), new Vector2(0.5f, 0f), new Vector2(0f, 155f), new Vector2(960f, 210f));

            RectTransform queueDock = UIBuilderHelper.CreateRect("QueueDock", bottomRow, new Vector2(0f, 0.5f), new Vector2(0f, 0.5f), new Vector2(365f, 0f), new Vector2(700f, 195f));
            Image trayBg = queueDock.gameObject.AddComponent<Image>();
            trayBg.sprite = GamePalette.LoadSprite("Art/panel_tray", new Vector4(36, 36, 36, 36));
            trayBg.type = Image.Type.Sliced;

            for (int i = 0; i < 3; i++)
            {
                float x = -215f + i * 215f;
                RectTransform slotRt = UIBuilderHelper.CreateRect($"QueueSlot_{i}", queueDock, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(x, 0f), new Vector2(200f, 165f));
                Image slotBg = slotRt.gameObject.AddComponent<Image>();
                slotBg.sprite = GamePalette.GetFallbackRoundedSprite();
                slotBg.type = Image.Type.Sliced;
                slotBg.color = i == 0 ? new Color(0.5f, 0.95f, 1f, 0.14f) : new Color(1f, 1f, 1f, 0.04f);

                if (i == 0)
                {
                    Text nextLbl = UIBuilderHelper.CreateLabel("NextLbl", slotRt, "NEXT", 18, GamePalette.AccentCyan);
                    nextLbl.rectTransform.anchoredPosition = new Vector2(0f, 74f);
                }

                RectTransform miniRoot = UIBuilderHelper.CreateRect("Mini", slotRt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(160f, 145f));
                PieceTraySlot slot = slotRt.gameObject.AddComponent<PieceTraySlot>();
                slot.Initialize(i, slotBg, miniRoot);
                _queueSlots[i] = slot;
            }

            Sprite slateSp = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));

            Button hammerBtn = UIBuilderHelper.CreateButton("BtnHammer", bottomRow, slateSp, Color.white, new Vector2(315f, 46f), new Vector2(106f, 106f));
            _hammerBtnImg = hammerBtn.GetComponent<Image>();
            hammerBtn.onClick.AddListener(HandleHammerButton);
            Image hammerIcon = UIBuilderHelper.CreateImage("IconHammer", hammerBtn.GetComponent<RectTransform>(), GamePalette.LoadSprite("Art/icon_hammer"), Color.white);
            hammerIcon.rectTransform.sizeDelta = new Vector2(72f, 72f);
            _hammerBadgeText = CreateCornerBadge(hammerBtn.GetComponent<RectTransform>(), GamePalette.PlayGreen);

            Button refreshBtn = UIBuilderHelper.CreateButton("BtnRefresh", bottomRow, slateSp, Color.white, new Vector2(432f, 46f), new Vector2(106f, 106f));
            refreshBtn.onClick.AddListener(HandleRefreshButton);
            Image refreshIcon = UIBuilderHelper.CreateImage("IconRefresh", refreshBtn.GetComponent<RectTransform>(), GamePalette.LoadSprite("Art/icon_refresh"), Color.white);
            refreshIcon.rectTransform.sizeDelta = new Vector2(70f, 70f);
            _refreshBadgeText = CreateCornerBadge(refreshBtn.GetComponent<RectTransform>(), GamePalette.Hex("#1D9AEF"));
        }

        private Text CreateCornerBadge(Transform parent, Color bg)
        {
            Image badge = UIBuilderHelper.CreateImage("Badge", parent, GamePalette.GetFallbackRoundedSprite(), bg, Image.Type.Sliced);
            badge.rectTransform.anchoredPosition = new Vector2(38f, -38f);
            badge.rectTransform.sizeDelta = new Vector2(46f, 36f);
            Text t = UIBuilderHelper.CreateLabel("Count", badge.rectTransform, "2", 20, Color.white);
            t.rectTransform.sizeDelta = new Vector2(42f, 34f);
            return t;
        }

        private void BuildOverlays(Transform root)
        {
            RectTransform pRt = UIBuilderHelper.CreateStretch("PauseOverlay", root);
            _pauseOverlay = pRt.gameObject;
            _pauseOverlay.AddComponent<Image>().color = new Color(0.02f, 0.03f, 0.08f, 0.80f);

            RectTransform pCard = UIBuilderHelper.CreateRect("Card", pRt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(680f, 640f));
            Image pBg = pCard.gameObject.AddComponent<Image>();
            pBg.sprite = GamePalette.LoadSprite("Art/panel_board", new Vector4(36, 36, 36, 36));
            pBg.type = Image.Type.Sliced;
            pBg.color = GamePalette.Hex("#1F2C56");

            UIBuilderHelper.CreateLabel("Title", pCard, "PAUSED", 64, Color.white).rectTransform.anchoredPosition = new Vector2(0f, 220f);

            Sprite playSp = GamePalette.LoadSprite("Art/btn_play", new Vector4(36, 36, 36, 36));
            Sprite slateSp = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));

            Button resume = UIBuilderHelper.CreateButton("BtnResume", pCard, playSp, Color.white, new Vector2(0f, 80f), new Vector2(520f, 108f));
            UIBuilderHelper.CreateLabel("Txt", resume.GetComponent<RectTransform>(), "RESUME", 40, Color.white);
            resume.onClick.AddListener(() => { _audio.PlayClick(); _paused = false; _pauseOverlay.SetActive(false); });

            Button restart = UIBuilderHelper.CreateButton("BtnRestart", pCard, slateSp, Color.white, new Vector2(0f, -50f), new Vector2(520f, 96f));
            UIBuilderHelper.CreateLabel("Txt", restart.GetComponent<RectTransform>(), "RESTART RUN", 32, GamePalette.AccentGold);
            restart.onClick.AddListener(() => { _audio.PlayClick(); StartNewRun(); });

            Button home = UIBuilderHelper.CreateButton("BtnHome", pCard, slateSp, GamePalette.Hex("#C82D49"), new Vector2(0f, -175f), new Vector2(520f, 96f));
            UIBuilderHelper.CreateLabel("Txt", home.GetComponent<RectTransform>(), "FRONT PAGE", 32, Color.white);
            home.onClick.AddListener(() => { _audio.PlayClick(); OnExitHomeRequested?.Invoke(); });
            _pauseOverlay.SetActive(false);

            RectTransform gRt = UIBuilderHelper.CreateStretch("GameOverOverlay", root);
            _gameOverOverlay = gRt.gameObject;
            _gameOverOverlay.AddComponent<Image>().color = new Color(0.02f, 0.03f, 0.08f, 0.84f);

            RectTransform gCard = UIBuilderHelper.CreateRect("Card", gRt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(720f, 680f));
            Image gBg = gCard.gameObject.AddComponent<Image>();
            gBg.sprite = GamePalette.LoadSprite("Art/panel_board", new Vector4(36, 36, 36, 36));
            gBg.type = Image.Type.Sliced;
            gBg.color = GamePalette.Hex("#25335E");

            Text newHigh = UIBuilderHelper.CreateLabel("NewHighBadge", gCard, "NEW HIGH SCORE!", 28, GamePalette.AccentGold);
            newHigh.rectTransform.anchoredPosition = new Vector2(0f, 250f);
            _newHighBadge = newHigh.gameObject;

            UIBuilderHelper.CreateLabel("Title", gCard, "GAME OVER", 60, Color.white).rectTransform.anchoredPosition = new Vector2(0f, 185f);
            _gameOverScoreTxt = UIBuilderHelper.CreateLabel("Score", gCard, "Final Score: 0", 42, Color.white);
            _gameOverScoreTxt.rectTransform.anchoredPosition = new Vector2(0f, 75f);
            _gameOverHighTxt = UIBuilderHelper.CreateLabel("High", gCard, "High Score: 0", 36, GamePalette.AccentGold);
            _gameOverHighTxt.rectTransform.anchoredPosition = new Vector2(0f, 10f);

            Button playAgain = UIBuilderHelper.CreateButton("BtnAgain", gCard, playSp, Color.white, new Vector2(0f, -125f), new Vector2(540f, 112f));
            UIBuilderHelper.CreateLabel("Txt", playAgain.GetComponent<RectTransform>(), "RESTART", 40, Color.white);
            playAgain.onClick.AddListener(() => { _audio.PlayClick(); StartNewRun(); });

            Button goHome = UIBuilderHelper.CreateButton("BtnGoHome", gCard, slateSp, Color.white, new Vector2(0f, -245f), new Vector2(360f, 84f));
            UIBuilderHelper.CreateLabel("Txt", goHome.GetComponent<RectTransform>(), "HOME", 30, Color.white);
            goHome.onClick.AddListener(() => { _audio.PlayClick(); OnExitHomeRequested?.Invoke(); });
            _gameOverOverlay.SetActive(false);
        }

        private void Update()
        {
            if (Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.P))
            {
                if (!_gameOver)
                {
                    _paused = !_paused;
                    _pauseOverlay.SetActive(_paused);
                }
            }

            if (_paused || _gameOver || _hammerMode) return;

            if (Input.GetKeyDown(KeyCode.LeftArrow) || Input.GetKeyDown(KeyCode.A)) MoveHorizontal(-1);
            if (Input.GetKeyDown(KeyCode.RightArrow) || Input.GetKeyDown(KeyCode.D)) MoveHorizontal(1);
            if (Input.GetKeyDown(KeyCode.UpArrow) || Input.GetKeyDown(KeyCode.W) || Input.GetKeyDown(KeyCode.R)) RotateActive();
            if (Input.GetKeyDown(KeyCode.Space) || Input.GetKeyDown(KeyCode.Return)) HardDrop();

            bool keyDown = Input.GetKey(KeyCode.DownArrow) || Input.GetKey(KeyCode.S);
            bool activeSoft = _softDropping || keyDown;

            if (_holdDir != 0)
            {
                _holdDirRepeatTimer -= Time.unscaledDeltaTime;
                if (_holdDirRepeatTimer <= 0f)
                {
                    _holdDirRepeatTimer = 0.11f;
                    MoveHorizontal(_holdDir);
                }
            }

            if (_activePiece == null || _isResolvingLines) return;

            float dt = Mathf.Min(0.05f, Time.unscaledDeltaTime);
            bool canFall = _model.CanPlace(_activePiece.Template, _activeRow + 1, _activeCol);

            if (!canFall)
            {
                _subRow = 0f;
                UpdateFallingVisualPosition();
                _lockElapsed += dt;
                if (_lockElapsed >= (activeSoft ? 0.08f : 0.24f))
                    LockActivePieceAt(_activeRow, _activeCol);
            }
            else
            {
                _lockElapsed = 0f;
                float baseSpeed = BoardModel.GetFallSpeedForLevel(_progress.Level);
                float speed = activeSoft ? Mathf.Max(8.5f, baseSpeed * 3.5f) : baseSpeed;
                _subRow += dt * speed;

                while (_subRow >= 1f && _model.CanPlace(_activePiece.Template, _activeRow + 1, _activeCol))
                {
                    _activeRow++;
                    _subRow -= 1f;
                }
                if (!_model.CanPlace(_activePiece.Template, _activeRow + 1, _activeCol))
                    _subRow = 0f;

                UpdateFallingVisualPosition();
            }
        }

        private void TriggerGameOver()
        {
            StopAllCoroutines();
            _activePiece = null;
            _fallingPieceRt = null;
            _softDropping = false;
            _holdDir = 0;
            _isResolvingLines = false;
            ClearLayer(_fallingLayer);
            _gameOver = true;
            _audio.PlayGameOver();
            if (_progress.HapticsEnabled) StartCoroutine(ParticleBurstFX.ShakeRect(_boardFrameRect, 12f, 0.24f));
            _newHighBadge.SetActive(_newHighScore);
            _gameOverScoreTxt.text = $"Final Score: {_score:N0}";
            _gameOverHighTxt.text = $"High Score: {_progress.HighScore:N0}";
            _gameOverOverlay.SetActive(true);
            _progress.CurrentScore = _score;
            _progress.GamesPlayed++;
            _progress.Save();
            OnProgressDelta?.Invoke(_score, 0, 0, 0, 0, 0, true);
        }

        private void SpawnNextPiece()
        {
            if (_model.HasStackReachedTop())
            {
                TriggerGameOver();
                return;
            }

            PieceData next = _queue[0] ?? _model.GenerateSingleQueuePiece(_progress.Level);
            int spawnCol = _model.FindSpawnCol(next.Template);
            if (spawnCol < 0)
            {
                TriggerGameOver();
                return;
            }

            _queue = new[]
            {
                _queue[1] ?? _model.GenerateSingleQueuePiece(_progress.Level),
                _queue[2] ?? _model.GenerateSingleQueuePiece(_progress.Level),
                _model.GenerateSingleQueuePiece(_progress.Level, _queue[2]?.Color)
            };

            _activePiece = next;
            _activeRow = 0;
            _activeCol = spawnCol;
            _subRow = 0f;
            _lockElapsed = 0f;
            _lockResets = 0;

            RebuildFallingPieceVisual();
            RefreshQueueVisuals();
            RefreshBoardAndGhostVisuals(null);
        }

        private void MoveHorizontal(int deltaCol)
        {
            if (_paused || _gameOver || _hammerMode || _isResolvingLines || _activePiece == null) return;
            int nextCol = _activeCol + deltaCol;
            if (!_model.CanPlace(_activePiece.Template, _activeRow, nextCol)) return;

            if (_subRow > 0.25f && !_model.CanPlace(_activePiece.Template, _activeRow + 1, nextCol))
                _subRow = 0f;

            _activeCol = nextCol;
            if (_lockResets < 6) { _lockElapsed = 0f; _lockResets++; }
            _audio.PlayPickup();
            UpdateFallingVisualPosition();
            RefreshBoardAndGhostVisuals(null);
        }

        private void RotateActive()
        {
            if (_paused || _gameOver || _hammerMode || _isResolvingLines || _activePiece == null) return;
            if (!_model.TryRotateFallingPiece(_activePiece.Template, _activeRow, _activeCol, out ShapeTemplate rotated, out int kickedCol))
                return;

            _activePiece = new PieceData(_activePiece.Uid, rotated, _activePiece.Color);
            _activeCol = kickedCol;
            if (_subRow > 0.25f && !_model.CanPlace(_activePiece.Template, _activeRow + 1, _activeCol))
                _subRow = 0f;

            if (_lockResets < 6) { _lockElapsed = 0f; _lockResets++; }
            _audio.PlayClick();
            RebuildFallingPieceVisual();
            RefreshBoardAndGhostVisuals(null);
        }

        private void HardDrop()
        {
            if (_paused || _gameOver || _hammerMode || _isResolvingLines || _activePiece == null) return;
            int dropRow = _model.ComputeLandingRowFrom(_activePiece.Template, _activeRow, _activeCol);
            if (dropRow < 0) return;

            int dist = Mathf.Max(0, dropRow - _activeRow);
            _score += dist * 2;
            LockActivePieceAt(dropRow, _activeCol);
        }

        private void LockActivePieceAt(int lockRow, int lockCol)
        {
            PieceData piece = _activePiece;
            _activePiece = null;
            _fallingPieceRt = null;
            ClearLayer(_fallingLayer);

            List<int> fullRows = new List<int>();
            List<int> fullCols = new List<int>();
            int placePts = _model.LandPieceAtDropRow(piece, lockRow, lockCol, fullRows, fullCols);
            _score += placePts;
            _progress.CurrentScore = _score;
            if (_score > _progress.HighScore) { _progress.HighScore = _score; _newHighScore = true; }
            _progress.Xp += placePts;
            CheckLevelUp();
            _progress.Save();
            if (fullRows.Count == 0 && fullCols.Count == 0)
                OnProgressDelta?.Invoke(_score, placePts, 0, 0, 0, 0, false);

            _audio.PlayPlace();
            RefreshBoardAndGhostVisuals(null);
            foreach (CellOffset cell in piece.Template.Cells)
                StartCoroutine(ParticleBurstFX.PopScale(_cellBlocks[lockRow + cell.Row, lockCol + cell.Col].transform, 0.72f, 0.16f));

            if (fullRows.Count > 0 || fullCols.Count > 0)
            {
                _isResolvingLines = true;
                StartCoroutine(ResolveLinesAndSpawnCoroutine(fullRows, fullCols));
            }
            else
            {
                _combo = 0;
                SpawnNextPiece();
            }
            RefreshHud();
        }

        private IEnumerator ResolveLinesAndSpawnCoroutine(List<int> fullRows, List<int> fullCols)
        {
            while (fullRows.Count > 0 || fullCols.Count > 0)
            {
                bool bottomFull = fullRows.Contains(BoardModel.Size - 1);
                HashSet<int> lockSet = new HashSet<int>();
                foreach (int r in fullRows)
                    for (int c = 0; c < BoardModel.Size; c++) lockSet.Add(r * BoardModel.Size + c);
                foreach (int c in fullCols)
                    for (int r = 0; r < BoardModel.Size; r++) lockSet.Add(r * BoardModel.Size + c);

                RefreshBoardAndGhostVisuals(lockSet);
                if (bottomFull) SpawnFloatingCallout("ROW COMPLETE!", GamePalette.AccentGold);
                yield return new WaitForSecondsRealtime(0.23f);

                PlacementResult res = _model.ClearLinesAndCascade(fullRows, fullCols, _combo);
                int linesDelta = fullRows.Count + fullCols.Count;
                _combo = res.NextCombo;
                _score += res.PointsEarned;
                _progress.CurrentScore = _score;
                if (_score > _progress.HighScore) { _progress.HighScore = _score; _newHighScore = true; }
                _progress.Coins += res.CoinsEarned;
                _progress.Xp += res.PointsEarned;
                _progress.LinesClearedTotal += linesDelta;
                CheckLevelUp();
                _progress.Save();
                OnProgressDelta?.Invoke(_score, res.PointsEarned, res.CoinsEarned, linesDelta, 0, 0, false);

                _audio.PlayClear(_combo);
                foreach (ClearedCellInfo cleared in res.ClearedCells)
                    _particles.SpawnCellBurst(_cellBackgrounds[cleared.Row, cleared.Col].rectTransform.anchoredPosition, cleared.Color, 12);
                if (_progress.HapticsEnabled) StartCoroutine(ParticleBurstFX.ShakeRect(_boardFrameRect, 12f, 0.24f));

                string label = _combo > 1 ? $"COMBO x{_combo}! +{res.PointsEarned}" : $"+{res.PointsEarned}!";
                SpawnFloatingCallout(label, GamePalette.AccentCyan);

                RefreshBoardAndGhostVisuals(null);
                RefreshHud();

                yield return StartCoroutine(AnimateCascadeDrop(res.DroppedOffsets));
                _model.FindCompletedLines(fullRows, fullCols);
            }

            _isResolvingLines = false;
            SpawnNextPiece();
            RefreshHud();
        }

        private void OnCellClicked(int row, int col)
        {
            if (_paused || _gameOver) return;

            if (_hammerMode)
            {
                List<ClearedCellInfo> smashed = _model.ApplyHammerSmash(row, col, _cascadeOffsets);
                if (smashed.Count == 0) return;

                _audio.PlayHammer();
                foreach (ClearedCellInfo item in smashed)
                    _particles.SpawnCellBurst(_cellBackgrounds[item.Row, item.Col].rectTransform.anchoredPosition, item.Color, 14);
                if (_progress.HapticsEnabled) StartCoroutine(ParticleBurstFX.ShakeRect(_boardFrameRect, 14f, 0.25f));

                _progress.Hammers = Mathf.Max(0, _progress.Hammers - 1);
                int smashXp = smashed.Count * 15;
                _progress.Xp += smashXp;
                CheckLevelUp();
                _progress.Save();
                OnProgressDelta?.Invoke(_score, smashXp, 0, 0, -1, 0, false);

                _hammerMode = false;
                StartCoroutine(PostHammerResolveSequence());
                return;
            }

            if (_activePiece != null && !_isResolvingLines)
            {
                if (col < _activeCol) MoveHorizontal(-1);
                else if (col >= _activeCol + _activePiece.Template.Cols) MoveHorizontal(1);
                else RotateActive();
            }
        }

        private IEnumerator PostHammerResolveSequence()
        {
            _isResolvingLines = true;
            RefreshBoardAndGhostVisuals(null);
            yield return StartCoroutine(AnimateCascadeDrop(_cascadeOffsets));
            List<int> fullRows = new List<int>();
            List<int> fullCols = new List<int>();
            _model.FindCompletedLines(fullRows, fullCols);
            if (fullRows.Count > 0 || fullCols.Count > 0)
            {
                yield return StartCoroutine(ResolveLinesAndSpawnCoroutine(fullRows, fullCols));
            }
            else
            {
                _isResolvingLines = false;
                if (_model.HasStackReachedTop())
                    TriggerGameOver();
            }
            RefreshHud();
        }

        private IEnumerator AnimateCascadeDrop(Dictionary<int, int> droppedOffsets)
        {
            if (droppedOffsets == null || droppedOffsets.Count == 0) yield break;
            int maxDrop = 0;
            foreach (KeyValuePair<int, int> kv in droppedOffsets)
                if (kv.Value > maxDrop) maxDrop = kv.Value;

            float stepDist = _cellBackgrounds[0, 0].rectTransform.rect.height + 6f;
            float dur = Mathf.Min(0.26f, 0.1f + maxDrop * 0.036f);
            float elapsed = 0f;

            while (elapsed < dur)
            {
                elapsed += Time.unscaledDeltaTime;
                float t = Mathf.Clamp01(elapsed / dur);
                float remain = 1f - (t * t);

                foreach (KeyValuePair<int, int> kv in droppedOffsets)
                {
                    int r = kv.Key / BoardModel.Size;
                    int c = kv.Key % BoardModel.Size;
                    _cellBlocks[r, c].rectTransform.anchoredPosition = new Vector2(0f, kv.Value * stepDist * remain);
                }
                yield return null;
            }

            foreach (KeyValuePair<int, int> kv in droppedOffsets)
            {
                int r = kv.Key / BoardModel.Size;
                int c = kv.Key % BoardModel.Size;
                _cellBlocks[r, c].rectTransform.anchoredPosition = Vector2.zero;
            }
        }

        private void CheckLevelUp()
        {
            while (_progress.Xp >= BoardModel.XpRequiredForLevel(_progress.Level))
            {
                _progress.Xp -= BoardModel.XpRequiredForLevel(_progress.Level);
                _progress.Level++;
                _progress.Coins += 50;
                _audio.PlayReward();
                SpawnFloatingCallout($"LEVEL {_progress.Level}! SPEED UP!", GamePalette.AccentCyan);
            }
        }

        private void HandleHammerButton()
        {
            _audio.PlayClick();
            if (_progress.Hammers <= 0)
            {
                if (_progress.Coins >= 100)
                {
                    if (OnInlineConsumableRequested != null)
                    {
                        OnInlineConsumableRequested.Invoke("hammer", () =>
                        {
                            _hammerMode = true;
                            RefreshBoardAndGhostVisuals(null);
                            RefreshHud();
                        });
                    }
                    else
                    {
                        _progress.Coins -= 100;
                        _progress.Hammers += 1;
                        _progress.Save();
                        _hammerMode = true;
                        RefreshHud();
                    }
                }
                else
                {
                    OnOpenShopRequested?.Invoke();
                }
                return;
            }
            _hammerMode = !_hammerMode;
            RefreshBoardAndGhostVisuals(null);
            RefreshHud();
        }

        private void HandleRefreshButton()
        {
            if (_paused || _gameOver || _isResolvingLines) return;
            _audio.PlayClick();

            if (_freeRefreshLeft > 0)
            {
                _freeRefreshLeft--;
            }
            else if (_progress.Refreshes > 0)
            {
                _progress.Refreshes--;
                _progress.Save();
                OnProgressDelta?.Invoke(_score, 0, 0, 0, 0, -1, false);
            }
            else if (_progress.Coins >= 40)
            {
                if (OnInlineConsumableRequested != null)
                {
                    OnInlineConsumableRequested.Invoke("single_refresh", () =>
                    {
                        _queue = _model.GenerateQueue(_progress.Level);
                        RefreshQueueVisuals();
                        RefreshHud();
                    });
                    return;
                }
                _progress.Coins -= 40;
                _progress.Save();
            }
            else
            {
                OnOpenShopRequested?.Invoke();
                return;
            }

            _queue = _model.GenerateQueue(_progress.Level);
            RefreshQueueVisuals();
            RefreshHud();
        }

        private void RebuildFallingPieceVisual()
        {
            ClearLayer(_fallingLayer);
            _fallingPieceRt = null;
            if (_activePiece == null) return;

            _fallingPieceRt = UIBuilderHelper.CreateRect("FallingPiece", _fallingLayer, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(300f, 300f));
            float cell = _cellBackgrounds[0, 0].rectTransform.rect.width;
            if (cell <= 1f) cell = 96f;
            Sprite sp = GamePalette.LoadSprite(GamePalette.GetBlockResourceName(_activePiece.Color));
            float ox = (_activePiece.Template.Cols - 1) * 0.5f;
            float oy = (_activePiece.Template.Rows - 1) * 0.5f;

            foreach (CellOffset c in _activePiece.Template.Cells)
            {
                Image img = UIBuilderHelper.CreateImage("Cell", _fallingPieceRt, sp, Color.white);
                img.rectTransform.anchoredPosition = new Vector2((c.Col - ox) * (cell + 6f), -(c.Row - oy) * (cell + 6f));
                img.rectTransform.sizeDelta = new Vector2(cell, cell);
            }
            UpdateFallingVisualPosition();
        }

        private void UpdateFallingVisualPosition()
        {
            if (_fallingPieceRt == null || _activePiece == null) return;
            Vector2 topCenter = ComputePieceAnchoredCenter(_activePiece, _activeCol, _activeRow);
            float step = _cellBackgrounds[0, 0].rectTransform.rect.height + 6f;
            _fallingPieceRt.anchoredPosition = topCenter - new Vector2(0f, _subRow * step);
        }

        private Vector2 ComputePieceAnchoredCenter(PieceData piece, int col, int row)
        {
            Vector2 tl = _cellBackgrounds[row, col].rectTransform.anchoredPosition;
            Vector2 br = _cellBackgrounds[row + piece.Template.Rows - 1, col + piece.Template.Cols - 1].rectTransform.anchoredPosition;
            return (tl + br) * 0.5f;
        }

        private void RefreshBoardAndGhostVisuals(HashSet<int> lockedKeys)
        {
            bool dangerZone = false;
            for (int c = 0; c < BoardModel.Size; c++)
                if (_model.Grid[1, c].HasValue) { dangerZone = true; break; }

            for (int r = 0; r < BoardModel.Size; r++)
            {
                for (int c = 0; c < BoardModel.Size; c++)
                {
                    int key = r * BoardModel.Size + c;
                    bool isLocked = lockedKeys != null && lockedKeys.Contains(key);
                    Color baseBg = (r == 0 && dangerZone) ? new Color(0.36f, 0.14f, 0.22f, 1f) : GamePalette.BoardCellEmpty;
                    _cellBackgrounds[r, c].color = isLocked ? GamePalette.AccentGold : baseBg;

                    BlockColor? val = _model.Grid[r, c];
                    Image blockImg = _cellBlocks[r, c];
                    if (val.HasValue)
                    {
                        blockImg.gameObject.SetActive(true);
                        blockImg.sprite = GamePalette.LoadSprite(GamePalette.GetBlockResourceName(val.Value));
                        blockImg.color = isLocked ? new Color(1f, 0.96f, 0.72f, 1f) : Color.white;
                    }
                    else
                    {
                        blockImg.gameObject.SetActive(false);
                    }
                }
            }

            if (_activePiece != null && !_hammerMode && _progress.GhostPreview && lockedKeys == null)
            {
                int dropRow = _model.PreviewLandingFrom(_activePiece.Template, _activeRow, _activeCol, _previewRows, _previewCols);
                if (dropRow >= 0)
                {
                    Sprite sp = GamePalette.LoadSprite(GamePalette.GetBlockResourceName(_activePiece.Color));
                    foreach (CellOffset cell in _activePiece.Template.Cells)
                    {
                        int rr = dropRow + cell.Row;
                        int cc = _activeCol + cell.Col;
                        if (!_model.Grid[rr, cc].HasValue)
                        {
                            _cellBlocks[rr, cc].gameObject.SetActive(true);
                            _cellBlocks[rr, cc].sprite = sp;
                            _cellBlocks[rr, cc].color = new Color(1f, 1f, 1f, 0.38f);
                        }
                    }

                    Color goldGlow = new Color(0.98f, 0.81f, 0.22f, 0.36f);
                    foreach (int r in _previewRows)
                        for (int c = 0; c < BoardModel.Size; c++) _cellBackgrounds[r, c].color = goldGlow;
                    foreach (int c in _previewCols)
                        for (int r = 0; r < BoardModel.Size; r++) _cellBackgrounds[r, c].color = goldGlow;
                }
            }
        }

        private void RefreshQueueVisuals()
        {
            for (int i = 0; i < 3; i++)
                _queueSlots[i].SetPiece(_queue[i]);
        }

        private void RefreshHud()
        {
            _scoreText.text = _score.ToString("N0");
            _highScoreText.text = Mathf.Max(_progress.HighScore, _score).ToString("N0");
            _coinsText.text = _progress.Coins.ToString("N0");
            if (_profNameText != null) _profNameText.text = _progress.PlayerName;
            if (_profInitText != null) _profInitText.text = _progress.GetInitials();
            if (_profAvatarImg != null) _profAvatarImg.color = GamePalette.GetAvatarColor(_progress.AvatarId);
            _levelText.text = $"LVL {_progress.Level}";
            _xpFillImg.fillAmount = Mathf.Clamp01((float)_progress.Xp / BoardModel.XpRequiredForLevel(_progress.Level));

            float mult = BoardModel.GetFallSpeedForLevel(_progress.Level) / BoardModel.GetFallSpeedForLevel(1);
            _speedPillText.text = _hammerMode ? "SMASH!" : _combo > 1 ? $"STREAK x{_combo}" : $"{mult:0.0}x SPD";
            _hammerBadgeText.text = _progress.Hammers > 0 ? _progress.Hammers.ToString() : "+";
            _refreshBadgeText.text = _freeRefreshLeft > 0 ? "FREE" : (_progress.Refreshes > 0 ? _progress.Refreshes.ToString() : "40");
            _hammerBtnImg.color = _hammerMode ? GamePalette.AccentGold : Color.white;
        }

        private static void ClearLayer(RectTransform layer)
        {
            if (layer == null) return;
            for (int i = layer.childCount - 1; i >= 0; i--)
                Destroy(layer.GetChild(i).gameObject);
        }

        private void SpawnFloatingCallout(string text, Color color)
        {
            if (_fxLayer == null) return;
            Text t = UIBuilderHelper.CreateLabel("Callout", _fxLayer, text, 46, color);
            t.rectTransform.anchoredPosition = new Vector2(0f, 30f);
            t.rectTransform.sizeDelta = new Vector2(560f, 80f);
            StartCoroutine(AnimateCalloutRoutine(t));
        }

        private static IEnumerator AnimateCalloutRoutine(Text txt)
        {
            float elapsed = 0f;
            const float dur = 0.9f;
            Vector2 start = txt.rectTransform.anchoredPosition;
            while (elapsed < dur)
            {
                elapsed += Time.unscaledDeltaTime;
                float p = elapsed / dur;
                txt.rectTransform.anchoredPosition = start + new Vector2(0f, p * 90f);
                Color c = txt.color;
                c.a = 1f - p * p;
                txt.color = c;
                yield return null;
            }
            Destroy(txt.gameObject);
        }
    }
}
