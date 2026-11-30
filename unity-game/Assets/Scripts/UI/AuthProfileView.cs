using System;
using BlockBurst.Core;
using UnityEngine;
using UnityEngine.UI;

namespace BlockBurst.UI
{
    public sealed class AuthProfileView : MonoBehaviour
    {
        private static readonly string[] AvatarIds = { "cyan", "gold", "ruby", "emerald", "amethyst", "orange" };

        private GameObject _authOverlay;
        private Button _tabLoginBtn;
        private Button _tabRegisterBtn;
        private GameObject _nameFieldGroup;
        private GameObject _avatarPickerGroup;
        private InputField _nameInput;
        private InputField _emailInput;
        private InputField _passwordInput;
        private Text _authErrorText;
        private Text _authSubmitLabel;
        private Button _authSubmitBtn;

        private GameObject _profileOverlay;
        private Image _profAvatarBg;
        private Text _profAvatarInit;
        private Text _profNameTxt;
        private Text _profUserEmailTxt;
        private Text _profStatsTxt;
        private Text _profGearTxt;
        private InputField _editNameInput;
        private InputField _editUsernameInput;
        private Text _profileMsgTxt;

        private bool _isRegisterMode;
        private string _selectedAuthAvatar = "cyan";
        private string _selectedEditAvatar = "cyan";
        private bool _busy;

        private readonly Image[] _authAvatarBorders = new Image[6];
        private readonly Image[] _editAvatarBorders = new Image[6];

        public event Action<string, string> OnLoginSubmitted;
        public event Action<string, string, string, string> OnRegisterSubmitted;
        public event Action<string, string, string> OnProfileSaved;
        public event Action OnLogoutRequested;
        public event Action OnOpenWalletRequested;

        public void Build(Transform rootCanvas)
        {
            BuildAuthOverlay(rootCanvas);
            BuildProfileOverlay(rootCanvas);
        }

        public void ShowAuth(bool registerMode = false, string statusMessage = "")
        {
            if (_profileOverlay != null) _profileOverlay.SetActive(false);
            if (_authOverlay == null) return;
            _authOverlay.SetActive(true);
            _authOverlay.transform.SetAsLastSibling();
            SetBusy(false);
            SetAuthMode(registerMode);
            SetAuthError(statusMessage);
        }

        public void HideAuth()
        {
            if (_authOverlay != null) _authOverlay.SetActive(false);
            SetBusy(false);
        }

        public void ShowProfile(PlayerProgressData p)
        {
            if (_profileOverlay == null || p == null) return;
            _profileOverlay.SetActive(true);
            _profileOverlay.transform.SetAsLastSibling();
            _selectedEditAvatar = string.IsNullOrEmpty(p.AvatarId) ? "cyan" : p.AvatarId;

            if (_profAvatarBg != null) _profAvatarBg.color = GamePalette.GetAvatarColor(_selectedEditAvatar);
            if (_profAvatarInit != null) _profAvatarInit.text = p.GetInitials();
            if (_profNameTxt != null) _profNameTxt.text = p.PlayerName;
            if (_profUserEmailTxt != null) _profUserEmailTxt.text = $"@{p.Username}   •   {p.Email}";
            if (_profStatsTxt != null)
            {
                _profStatsTxt.text =
                    $"Coins: {p.Coins:N0}   |   High: {p.HighScore:N0}   |   Current: {p.CurrentScore:N0}\n" +
                    $"Level {p.Level}   |   Games: {p.GamesPlayed}   |   Lines: {p.LinesClearedTotal}   |   Badges: {p.AchievementsCount}";
            }
            if (_profGearTxt != null)
            {
                _profGearTxt.text = $"Equipped: Theme {p.ActiveTheme}   •   Nut {p.EquippedNut}   •   Bolt {p.EquippedBolt}";
            }

            if (_editNameInput != null) _editNameInput.text = p.PlayerName;
            if (_editUsernameInput != null) _editUsernameInput.text = p.Username;
            SetProfileMessage("");
            RefreshAvatarPicker(_editAvatarBorders, _selectedEditAvatar);
        }

        public void HideProfile()
        {
            if (_profileOverlay != null) _profileOverlay.SetActive(false);
        }

        public void SetAuthError(string msg)
        {
            SetBusy(false);
            if (_authErrorText != null) _authErrorText.text = msg ?? "";
        }

        public void SetProfileMessage(string msg, bool isError = false)
        {
            SetBusy(false);
            if (_profileMsgTxt != null)
            {
                _profileMsgTxt.text = msg ?? "";
                _profileMsgTxt.color = isError ? GamePalette.Hex("#FF7B95") : GamePalette.AccentCyan;
            }
        }

        public void SetBusy(bool busy)
        {
            _busy = busy;
            if (_authSubmitBtn != null) _authSubmitBtn.interactable = !busy;
            if (_authSubmitLabel != null)
            {
                _authSubmitLabel.text = busy
                    ? "PLEASE WAIT..."
                    : (_isRegisterMode ? "CREATE ACCOUNT" : "LOG IN");
            }
        }

        private void BuildAuthOverlay(Transform rootCanvas)
        {
            RectTransform overlayRt = UIBuilderHelper.CreateStretch("AuthOverlay", rootCanvas);
            _authOverlay = overlayRt.gameObject;

            UIBuilderHelper.CreateBackgroundCover("AuthBg", overlayRt, "Art/bg_frontpage");
            Image dim = UIBuilderHelper.CreateImage("Dim", overlayRt, GamePalette.GetFallbackRoundedSprite(), new Color(0.02f, 0.04f, 0.12f, 0.72f));
            dim.rectTransform.anchorMin = Vector2.zero;
            dim.rectTransform.anchorMax = Vector2.one;
            dim.rectTransform.offsetMin = Vector2.zero;
            dim.rectTransform.offsetMax = Vector2.zero;

            // Hero Header
            Text blk = UIBuilderHelper.CreateLabel("TxtBlock", overlayRt, "BLOCK", 92, GamePalette.AccentGold);
            blk.rectTransform.anchorMin = new Vector2(0.5f, 1f);
            blk.rectTransform.anchorMax = new Vector2(0.5f, 1f);
            blk.rectTransform.anchoredPosition = new Vector2(0f, -130f);
            blk.rectTransform.sizeDelta = new Vector2(680f, 110f);

            Text brst = UIBuilderHelper.CreateLabel("TxtBurst", overlayRt, "BURST!", 96, GamePalette.Hex("#38D6FF"));
            brst.rectTransform.anchorMin = new Vector2(0.5f, 1f);
            brst.rectTransform.anchorMax = new Vector2(0.5f, 1f);
            brst.rectTransform.anchoredPosition = new Vector2(0f, -225f);
            brst.rectTransform.sizeDelta = new Vector2(680f, 115f);

            RectTransform card = UIBuilderHelper.CreateRect("AuthCard", overlayRt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, -80f), new Vector2(880f, 1180f));
            Image cardBg = card.gameObject.AddComponent<Image>();
            cardBg.sprite = GamePalette.LoadSprite("Art/panel_board", new Vector4(36, 36, 36, 36));
            cardBg.type = Image.Type.Sliced;
            cardBg.color = GamePalette.Hex("#1A264D");

            // Tabs
            Sprite slateSp = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));
            _tabLoginBtn = UIBuilderHelper.CreateButton("TabLogin", card, slateSp, GamePalette.PlayGreen, new Vector2(-190f, 495f), new Vector2(360f, 84f));
            Text tLogin = UIBuilderHelper.CreateLabel("Txt", _tabLoginBtn.GetComponent<RectTransform>(), "LOG IN", 30, Color.white);
            tLogin.rectTransform.sizeDelta = new Vector2(320f, 70f);
            _tabLoginBtn.onClick.AddListener(() => SetAuthMode(false));

            _tabRegisterBtn = UIBuilderHelper.CreateButton("TabRegister", card, slateSp, GamePalette.Hex("#27355E"), new Vector2(190f, 495f), new Vector2(360f, 84f));
            Text tReg = UIBuilderHelper.CreateLabel("Txt", _tabRegisterBtn.GetComponent<RectTransform>(), "CREATE ACCOUNT", 28, Color.white);
            tReg.rectTransform.sizeDelta = new Vector2(330f, 70f);
            _tabRegisterBtn.onClick.AddListener(() => SetAuthMode(true));

            // Avatar Swatches (Register only)
            RectTransform avatarRow = UIBuilderHelper.CreateRect("AvatarPicker", card, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, 360f), new Vector2(760f, 110f));
            _avatarPickerGroup = avatarRow.gameObject;
            Text avLbl = UIBuilderHelper.CreateLabel("LblAvatar", avatarRow, "AVATAR COLOR", 22, GamePalette.AccentCyan, TextAnchor.MiddleLeft);
            avLbl.rectTransform.anchoredPosition = new Vector2(-240f, 42f);
            avLbl.rectTransform.sizeDelta = new Vector2(280f, 36f);
            BuildAvatarRow(avatarRow, -14f, _authAvatarBorders, id =>
            {
                _selectedAuthAvatar = id;
                RefreshAvatarPicker(_authAvatarBorders, _selectedAuthAvatar);
            });

            // Name Field (Register only)
            _nameInput = CreateInputField(card, "NameField", "DISPLAY NAME", "e.g. Alex Mercer", new Vector2(0f, 200f), false, out _nameFieldGroup);
            _emailInput = CreateInputField(card, "EmailField", "EMAIL ADDRESS", "player@example.com", new Vector2(0f, 35f), false, out _);
            _passwordInput = CreateInputField(card, "PasswordField", "PASSWORD", "Min. 6 characters", new Vector2(0f, -130f), true, out _);

            _authErrorText = UIBuilderHelper.CreateLabel("TxtError", card, "", 24, GamePalette.Hex("#FF7B95"), TextAnchor.MiddleCenter);
            _authErrorText.rectTransform.anchoredPosition = new Vector2(0f, -265f);
            _authErrorText.rectTransform.sizeDelta = new Vector2(760f, 76f);

            Sprite playSp = GamePalette.LoadSprite("Art/btn_play", new Vector4(36, 36, 36, 36));
            _authSubmitBtn = UIBuilderHelper.CreateButton("BtnAuthSubmit", card, playSp, Color.white, new Vector2(0f, -415f), new Vector2(760f, 118f));
            _authSubmitLabel = UIBuilderHelper.CreateLabel("TxtSubmit", _authSubmitBtn.GetComponent<RectTransform>(), "LOG IN", 40, Color.white);
            _authSubmitLabel.rectTransform.sizeDelta = new Vector2(680f, 90f);
            _authSubmitBtn.onClick.AddListener(HandleAuthSubmit);

            _authOverlay.SetActive(false);
        }

        private void BuildProfileOverlay(Transform rootCanvas)
        {
            RectTransform overlayRt = UIBuilderHelper.CreateStretch("ProfileOverlay", rootCanvas);
            _profileOverlay = overlayRt.gameObject;

            Image dim = _profileOverlay.AddComponent<Image>();
            dim.color = new Color(0.02f, 0.03f, 0.09f, 0.82f);

            RectTransform card = UIBuilderHelper.CreateRect("ProfileCard", overlayRt, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(880f, 1240f));
            Image cardBg = card.gameObject.AddComponent<Image>();
            cardBg.sprite = GamePalette.LoadSprite("Art/panel_board", new Vector4(36, 36, 36, 36));
            cardBg.type = Image.Type.Sliced;
            cardBg.color = GamePalette.Hex("#1A264D");

            Text title = UIBuilderHelper.CreateLabel("Title", card, "PLAYER PROFILE", 42, Color.white, TextAnchor.MiddleLeft);
            title.rectTransform.anchoredPosition = new Vector2(-130f, 540f);
            title.rectTransform.sizeDelta = new Vector2(520f, 64f);

            Sprite slateSp = GamePalette.LoadSprite("Art/btn_slate", new Vector4(24, 24, 24, 24));
            Button closeBtn = UIBuilderHelper.CreateButton("BtnClose", card, slateSp, Color.white, new Vector2(365f, 540f), new Vector2(76f, 76f));
            Text closeTxt = UIBuilderHelper.CreateLabel("X", closeBtn.GetComponent<RectTransform>(), "X", 34, Color.white);
            closeTxt.rectTransform.sizeDelta = new Vector2(60f, 60f);
            closeBtn.onClick.AddListener(HideProfile);

            // Header badge
            _profAvatarBg = UIBuilderHelper.CreateImage("Avatar", card, GamePalette.GetFallbackRoundedSprite(), GamePalette.Hex("#14B2FC"), Image.Type.Sliced);
            _profAvatarBg.rectTransform.anchoredPosition = new Vector2(-315f, 415f);
            _profAvatarBg.rectTransform.sizeDelta = new Vector2(124f, 124f);
            _profAvatarInit = UIBuilderHelper.CreateLabel("Init", _profAvatarBg.rectTransform, "PL", 48, Color.white);
            _profAvatarInit.rectTransform.sizeDelta = new Vector2(110f, 100f);

            _profNameTxt = UIBuilderHelper.CreateLabel("Name", card, "Player", 40, Color.white, TextAnchor.MiddleLeft);
            _profNameTxt.rectTransform.anchoredPosition = new Vector2(85f, 442f);
            _profNameTxt.rectTransform.sizeDelta = new Vector2(610f, 58f);

            _profUserEmailTxt = UIBuilderHelper.CreateLabel("UserEmail", card, "@player", 24, GamePalette.AccentCyan, TextAnchor.MiddleLeft);
            _profUserEmailTxt.rectTransform.anchoredPosition = new Vector2(85f, 386f);
            _profUserEmailTxt.rectTransform.sizeDelta = new Vector2(610f, 44f);

            // Stats card
            Image statsBox = UIBuilderHelper.CreateImage("StatsBox", card, GamePalette.GetFallbackRoundedSprite(), GamePalette.Hex("#111A38"), Image.Type.Sliced);
            statsBox.rectTransform.anchoredPosition = new Vector2(0f, 250f);
            statsBox.rectTransform.sizeDelta = new Vector2(770f, 136f);
            _profStatsTxt = UIBuilderHelper.CreateLabel("Stats", statsBox.rectTransform, "", 24, Color.white, TextAnchor.MiddleCenter);
            _profStatsTxt.rectTransform.sizeDelta = new Vector2(740f, 120f);

            _profGearTxt = UIBuilderHelper.CreateLabel("Gear", card, "", 22, GamePalette.AccentGold, TextAnchor.MiddleCenter);
            _profGearTxt.rectTransform.anchoredPosition = new Vector2(0f, 150f);
            _profGearTxt.rectTransform.sizeDelta = new Vector2(760f, 44f);

            // Edit profile fields
            _editNameInput = CreateInputField(card, "EditName", "DISPLAY NAME", "Your name", new Vector2(0f, 40f), false, out _);
            _editUsernameInput = CreateInputField(card, "EditUsername", "USERNAME (3-20 CHARS)", "player_tag", new Vector2(0f, -110f), false, out _);

            RectTransform editAvRow = UIBuilderHelper.CreateRect("EditAvatarRow", card, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(0f, -240f), new Vector2(760f, 100f));
            BuildAvatarRow(editAvRow, 0f, _editAvatarBorders, id =>
            {
                _selectedEditAvatar = id;
                RefreshAvatarPicker(_editAvatarBorders, _selectedEditAvatar);
            });

            _profileMsgTxt = UIBuilderHelper.CreateLabel("ProfMsg", card, "", 24, GamePalette.AccentCyan);
            _profileMsgTxt.rectTransform.anchoredPosition = new Vector2(0f, -330f);
            _profileMsgTxt.rectTransform.sizeDelta = new Vector2(760f, 44f);

            Button saveBtn = UIBuilderHelper.CreateButton("BtnSaveProfile", card, GamePalette.LoadSprite("Art/btn_play", new Vector4(36, 36, 36, 36)), Color.white, new Vector2(0f, -415f), new Vector2(760f, 96f));
            Text saveTxt = UIBuilderHelper.CreateLabel("Txt", saveBtn.GetComponent<RectTransform>(), "SAVE PROFILE", 34, Color.white);
            saveTxt.rectTransform.sizeDelta = new Vector2(680f, 80f);
            saveBtn.onClick.AddListener(HandleProfileSave);

            Button walletBtn = UIBuilderHelper.CreateButton("BtnOpenWallet", card, slateSp, GamePalette.Hex("#D99018"), new Vector2(-190f, -535f), new Vector2(360f, 86f));
            Text wTxt = UIBuilderHelper.CreateLabel("Txt", walletBtn.GetComponent<RectTransform>(), "COIN WALLET", 28, Color.white);
            wTxt.rectTransform.sizeDelta = new Vector2(320f, 68f);
            walletBtn.onClick.AddListener(() => { HideProfile(); OnOpenWalletRequested?.Invoke(); });

            Button logoutBtn = UIBuilderHelper.CreateButton("BtnLogout", card, slateSp, GamePalette.Hex("#B82644"), new Vector2(190f, -535f), new Vector2(360f, 86f));
            Text loTxt = UIBuilderHelper.CreateLabel("Txt", logoutBtn.GetComponent<RectTransform>(), "LOG OUT", 28, Color.white);
            loTxt.rectTransform.sizeDelta = new Vector2(320f, 68f);
            logoutBtn.onClick.AddListener(() => OnLogoutRequested?.Invoke());

            _profileOverlay.SetActive(false);
        }

        private void SetAuthMode(bool registerMode)
        {
            _isRegisterMode = registerMode;
            if (_nameFieldGroup != null) _nameFieldGroup.SetActive(registerMode);
            if (_avatarPickerGroup != null) _avatarPickerGroup.SetActive(registerMode);

            if (_tabLoginBtn != null)
            {
                Image img = _tabLoginBtn.GetComponent<Image>();
                if (img != null) img.color = !registerMode ? GamePalette.PlayGreen : GamePalette.Hex("#27355E");
            }
            if (_tabRegisterBtn != null)
            {
                Image img = _tabRegisterBtn.GetComponent<Image>();
                if (img != null) img.color = registerMode ? GamePalette.PlayGreen : GamePalette.Hex("#27355E");
            }

            SetAuthError("");
            RefreshAvatarPicker(_authAvatarBorders, _selectedAuthAvatar);
        }

        private void HandleAuthSubmit()
        {
            if (_busy) return;
            string email = _emailInput != null ? _emailInput.text.Trim() : "";
            string password = _passwordInput != null ? _passwordInput.text : "";

            if (string.IsNullOrEmpty(email) || !email.Contains("@") || !email.Contains("."))
            {
                SetAuthError("Please enter a valid email address.");
                return;
            }
            if (password.Length < 6)
            {
                SetAuthError("Password must be at least 6 characters.");
                return;
            }

            if (_isRegisterMode)
            {
                string fullName = _nameInput != null ? _nameInput.text.Trim() : "";
                if (fullName.Length < 2 || fullName.Length > 40)
                {
                    SetAuthError("Display name must be between 2 and 40 characters.");
                    return;
                }
                SetBusy(true);
                OnRegisterSubmitted?.Invoke(fullName, email, password, _selectedAuthAvatar);
            }
            else
            {
                SetBusy(true);
                OnLoginSubmitted?.Invoke(email, password);
            }
        }

        private void HandleProfileSave()
        {
            if (_busy) return;
            string fullName = _editNameInput != null ? _editNameInput.text.Trim() : "";
            string username = _editUsernameInput != null ? _editUsernameInput.text.Trim().ToLowerInvariant() : "";
            if (fullName.Length < 2 || fullName.Length > 40)
            {
                SetProfileMessage("Display name must be 2–40 characters.", true);
                return;
            }
            if (username.Length < 3 || username.Length > 20)
            {
                SetProfileMessage("Username must be 3–20 lowercase letters/numbers/_.", true);
                return;
            }
            SetProfileMessage("Saving profile...");
            OnProfileSaved?.Invoke(fullName, username, _selectedEditAvatar);
        }

        private static InputField CreateInputField(
            Transform parent,
            string name,
            string label,
            string placeholderText,
            Vector2 pos,
            bool isPassword,
            out GameObject groupOut)
        {
            RectTransform group = UIBuilderHelper.CreateRect(name, parent, new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), pos, new Vector2(760f, 130f));
            groupOut = group.gameObject;

            Text lbl = UIBuilderHelper.CreateLabel("Lbl", group, label, 22, GamePalette.AccentCyan, TextAnchor.MiddleLeft);
            lbl.rectTransform.anchoredPosition = new Vector2(0f, 44f);
            lbl.rectTransform.sizeDelta = new Vector2(760f, 34f);

            Image box = UIBuilderHelper.CreateImage("InputBg", group, GamePalette.GetFallbackRoundedSprite(), GamePalette.Hex("#0D152E"), Image.Type.Sliced, true);
            box.rectTransform.anchoredPosition = new Vector2(0f, -14f);
            box.rectTransform.sizeDelta = new Vector2(760f, 82f);

            Text ph = UIBuilderHelper.CreateLabel("Placeholder", box.rectTransform, placeholderText, 28, new Color(0.58f, 0.66f, 0.85f, 0.65f), TextAnchor.MiddleLeft, FontStyle.Normal, false);
            ph.rectTransform.anchorMin = Vector2.zero;
            ph.rectTransform.anchorMax = Vector2.one;
            ph.rectTransform.offsetMin = new Vector2(22f, 8f);
            ph.rectTransform.offsetMax = new Vector2(-22f, -8f);

            Text val = UIBuilderHelper.CreateLabel("Text", box.rectTransform, "", 30, Color.white, TextAnchor.MiddleLeft, FontStyle.Bold, false);
            val.supportRichText = false;
            val.rectTransform.anchorMin = Vector2.zero;
            val.rectTransform.anchorMax = Vector2.one;
            val.rectTransform.offsetMin = new Vector2(22f, 8f);
            val.rectTransform.offsetMax = new Vector2(-22f, -8f);

            InputField field = box.gameObject.AddComponent<InputField>();
            field.targetGraphic = box;
            field.textComponent = val;
            field.placeholder = ph;
            field.contentType = isPassword ? InputField.ContentType.Password : InputField.ContentType.Standard;
            return field;
        }

        private static void BuildAvatarRow(Transform parent, float y, Image[] bordersOut, Action<string> onPick)
        {
            for (int i = 0; i < AvatarIds.Length; i++)
            {
                string id = AvatarIds[i];
                float x = -300f + i * 120f;
                Image border = UIBuilderHelper.CreateImage($"Border_{id}", parent, GamePalette.GetFallbackRoundedSprite(), Color.clear, Image.Type.Sliced);
                border.rectTransform.anchoredPosition = new Vector2(x, y);
                border.rectTransform.sizeDelta = new Vector2(84f, 84f);
                bordersOut[i] = border;

                Button btn = UIBuilderHelper.CreateButton($"BtnAv_{id}", border.transform, GamePalette.GetFallbackRoundedSprite(), GamePalette.GetAvatarColor(id), Vector2.zero, new Vector2(72f, 72f));
                btn.onClick.AddListener(() => onPick?.Invoke(id));
            }
        }

        private static void RefreshAvatarPicker(Image[] borders, string activeId)
        {
            for (int i = 0; i < AvatarIds.Length; i++)
            {
                if (borders[i] == null) continue;
                borders[i].color = AvatarIds[i] == activeId ? Color.white : new Color(1f, 1f, 1f, 0.14f);
            }
        }
    }
}
