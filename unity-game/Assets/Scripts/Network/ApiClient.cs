using System;
using System.Collections;
using System.Text;
using BlockBurst.Core;
using UnityEngine;
using UnityEngine.Networking;

namespace BlockBurst.Network
{
    [Serializable]
    public sealed class ApiErrorDto
    {
        public string error;
    }

    [Serializable]
    public sealed class UserDto
    {
        public string id;
        public string name;
        public string username;
        public string email;
        public string avatarId;
        public string createdAt;
    }

    [Serializable]
    public sealed class AchievementDto
    {
        public string id;
        public string title;
        public string description;
        public int rewardCoins;
        public string unlockedAt;
    }

    [Serializable]
    public sealed class PlayerDataDto
    {
        public int coins;
        public int highScore;
        public int currentScore;
        public int level;
        public int xp;
        public int hammers;
        public int refreshes;
        public int dailyStreak;
        public string lastDailyClaimDate;
        public string boardTheme;
        public string[] unlockedThemes;
        public string equippedNut;
        public string[] unlockedNuts;
        public string equippedBolt;
        public string[] unlockedBolts;
        public AchievementDto[] achievements;
        public int gamesPlayed;
        public int linesClearedTotal;
        public string updatedAt;
    }

    [Serializable]
    public sealed class AuthSessionDto
    {
        public UserDto user;
        public PlayerDataDto playerData;
        public string token;
    }

    [Serializable]
    public sealed class SyncGameResponseDto
    {
        public PlayerDataDto playerData;
        public AchievementDto[] newlyUnlockedAchievements;
        public bool leveledUp;
        public int newLevel;
    }

    [Serializable]
    public sealed class PurchaseResponseDto
    {
        public PlayerDataDto playerData;
        public AchievementDto[] newlyUnlockedAchievements;
    }

    [Serializable]
    public sealed class ProfileUpdateResponseDto
    {
        public UserDto user;
    }

    [Serializable]
    internal sealed class RegisterBody
    {
        public string name;
        public string email;
        public string password;
        public string avatarId;
    }

    [Serializable]
    internal sealed class LoginBody
    {
        public string email;
        public string password;
    }

    [Serializable]
    internal sealed class ProfilePatchBody
    {
        public string name;
        public string username;
        public string avatarId;
    }

    [Serializable]
    internal sealed class SyncGameBody
    {
        public int currentScore;
        public int xpEarned;
        public int coinsEarned;
        public int linesClearedDelta;
        public int hammersDelta;
        public int refreshesDelta;
        public bool gameEnded;
    }

    [Serializable]
    internal sealed class PurchaseBody
    {
        public string category;
        public string itemId;
    }

    [Serializable]
    internal sealed class TopupBody
    {
        public string bundleId;
    }

    /// <summary>
    /// UnityWebRequest client talking to the local/remote Block Burst Node+SQLite backend.
    /// Shares the exact account identity, wallet coins, high score, boosters, themes, nuts &amp; bolts, and achievements.
    /// </summary>
    public sealed class ApiClient : MonoBehaviour
    {
        public const string DefaultBaseUrl = "http://localhost:4000";

        public string BaseUrl { get; set; } = DefaultBaseUrl;

        public static void ApplyToProgress(PlayerProgressData target, UserDto user, PlayerDataDto remote, string token = null)
        {
            if (target == null) return;
            if (!string.IsNullOrEmpty(token)) target.AuthToken = token;

            if (user != null)
            {
                target.UserId = user.id ?? "";
                target.PlayerName = string.IsNullOrWhiteSpace(user.name) ? "Player" : user.name;
                target.Username = string.IsNullOrWhiteSpace(user.username) ? "player" : user.username;
                target.Email = user.email ?? "";
                target.AvatarId = string.IsNullOrWhiteSpace(user.avatarId) ? "cyan" : user.avatarId;
            }

            if (remote != null)
            {
                target.Coins = remote.coins;
                target.HighScore = remote.highScore;
                target.CurrentScore = remote.currentScore;
                target.Level = Mathf.Max(1, remote.level);
                target.Xp = remote.xp;
                target.Hammers = remote.hammers;
                target.Refreshes = remote.refreshes;
                target.DailyStreak = remote.dailyStreak;
                target.LastDailyClaimDate = remote.lastDailyClaimDate ?? "";
                target.ActiveTheme = GamePalette.ApiIdToTheme(remote.boardTheme);
                target.EquippedNut = GamePalette.ApiIdToNut(remote.equippedNut);
                target.EquippedBolt = GamePalette.ApiIdToBolt(remote.equippedBolt);
                target.GamesPlayed = remote.gamesPlayed;
                target.LinesClearedTotal = remote.linesClearedTotal;
                target.AchievementsCount = remote.achievements != null ? remote.achievements.Length : 0;

                target.UnlockedThemesMask = 1;
                if (remote.unlockedThemes != null)
                    foreach (string t in remote.unlockedThemes)
                        target.UnlockTheme(GamePalette.ApiIdToTheme(t));

                target.UnlockedNutsMask = 1;
                if (remote.unlockedNuts != null)
                    foreach (string n in remote.unlockedNuts)
                        target.UnlockNut(GamePalette.ApiIdToNut(n));

                target.UnlockedBoltsMask = 1;
                if (remote.unlockedBolts != null)
                    foreach (string b in remote.unlockedBolts)
                        target.UnlockBolt(GamePalette.ApiIdToBolt(b));
            }

            target.Save();
        }

        public void GetMe(string token, Action<AuthSessionDto> onSuccess, Action<string> onError)
        {
            StartCoroutine(SendRequest<AuthSessionDto>("GET", "/api/auth/me", null, token, onSuccess, onError));
        }

        public void Register(string name, string email, string password, string avatarId, Action<AuthSessionDto> onSuccess, Action<string> onError)
        {
            string json = JsonUtility.ToJson(new RegisterBody { name = name, email = email, password = password, avatarId = avatarId });
            StartCoroutine(SendRequest<AuthSessionDto>("POST", "/api/auth/register", json, null, onSuccess, onError));
        }

        public void Login(string email, string password, Action<AuthSessionDto> onSuccess, Action<string> onError)
        {
            string json = JsonUtility.ToJson(new LoginBody { email = email, password = password });
            StartCoroutine(SendRequest<AuthSessionDto>("POST", "/api/auth/login", json, null, onSuccess, onError));
        }

        public void Logout(string token, Action onComplete = null)
        {
            StartCoroutine(SendRequest<ApiErrorDto>("POST", "/api/auth/logout", "{}", token, _ => onComplete?.Invoke(), _ => onComplete?.Invoke()));
        }

        public void UpdateProfile(string token, string name, string username, string avatarId, Action<ProfileUpdateResponseDto> onSuccess, Action<string> onError)
        {
            string json = JsonUtility.ToJson(new ProfilePatchBody { name = name, username = username, avatarId = avatarId });
            StartCoroutine(SendRequest<ProfileUpdateResponseDto>("PATCH", "/api/profile", json, token, onSuccess, onError));
        }

        public void SyncGame(
            string token,
            int currentScore,
            int xpEarned,
            int coinsEarned,
            int linesClearedDelta,
            int hammersDelta,
            int refreshesDelta,
            bool gameEnded,
            Action<SyncGameResponseDto> onSuccess,
            Action<string> onError = null)
        {
            string json = JsonUtility.ToJson(new SyncGameBody
            {
                currentScore = currentScore,
                xpEarned = xpEarned,
                coinsEarned = coinsEarned,
                linesClearedDelta = linesClearedDelta,
                hammersDelta = hammersDelta,
                refreshesDelta = refreshesDelta,
                gameEnded = gameEnded
            });
            StartCoroutine(SendRequest<SyncGameResponseDto>("POST", "/api/game/sync", json, token, onSuccess, onError));
        }

        public void ClaimDaily(string token, Action<PurchaseResponseDto> onSuccess, Action<string> onError)
        {
            StartCoroutine(SendRequest<PurchaseResponseDto>("POST", "/api/wallet/daily", "{}", token, onSuccess, onError));
        }

        public void TopupCoins(string token, string bundleId, Action<PurchaseResponseDto> onSuccess, Action<string> onError)
        {
            string json = JsonUtility.ToJson(new TopupBody { bundleId = bundleId });
            StartCoroutine(SendRequest<PurchaseResponseDto>("POST", "/api/wallet/topup", json, token, onSuccess, onError));
        }

        public void PurchaseItem(string token, string category, string itemId, Action<PurchaseResponseDto> onSuccess, Action<string> onError)
        {
            string json = JsonUtility.ToJson(new PurchaseBody { category = category, itemId = itemId });
            StartCoroutine(SendRequest<PurchaseResponseDto>("POST", "/api/shop/purchase", json, token, onSuccess, onError));
        }

        public void EquipItem(string token, string category, string itemId, Action<PurchaseResponseDto> onSuccess, Action<string> onError)
        {
            string json = JsonUtility.ToJson(new PurchaseBody { category = category, itemId = itemId });
            StartCoroutine(SendRequest<PurchaseResponseDto>("POST", "/api/shop/equip", json, token, onSuccess, onError));
        }

        public void ResetProgress(string token, Action<PurchaseResponseDto> onSuccess, Action<string> onError)
        {
            StartCoroutine(SendRequest<PurchaseResponseDto>("POST", "/api/game/reset", "{}", token, onSuccess, onError));
        }

        private IEnumerator SendRequest<T>(
            string method,
            string path,
            string jsonBody,
            string bearerToken,
            Action<T> onSuccess,
            Action<string> onError)
        {
            string url = BaseUrl.TrimEnd('/') + path;
            using (UnityWebRequest req = new UnityWebRequest(url, method))
            {
                if (!string.IsNullOrEmpty(jsonBody))
                {
                    byte[] bodyRaw = Encoding.UTF8.GetBytes(jsonBody);
                    req.uploadHandler = new UploadHandlerRaw(bodyRaw);
                }
                req.downloadHandler = new DownloadHandlerBuffer();
                req.SetRequestHeader("Content-Type", "application/json");
                if (!string.IsNullOrEmpty(bearerToken))
                    req.SetRequestHeader("Authorization", "Bearer " + bearerToken);

                yield return req.SendWebRequest();

#if UNITY_2020_2_OR_NEWER
                bool failed = req.result != UnityWebRequest.Result.Success;
#else
                bool failed = req.isNetworkError || req.isHttpError;
#endif
                string raw = req.downloadHandler != null ? req.downloadHandler.text : "";

                if (failed || req.responseCode >= 400)
                {
                    string message = $"Request failed ({req.responseCode})";
                    if (!string.IsNullOrEmpty(raw))
                    {
                        try
                        {
                            ApiErrorDto errDto = JsonUtility.FromJson<ApiErrorDto>(raw);
                            if (errDto != null && !string.IsNullOrEmpty(errDto.error))
                                message = errDto.error;
                        }
                        catch
                        {
                            // Keep HTTP fallback message
                        }
                    }
                    else if (!string.IsNullOrEmpty(req.error))
                    {
                        message = req.error;
                    }
                    onError?.Invoke(message);
                    yield break;
                }

                try
                {
                    T parsed = string.IsNullOrEmpty(raw) ? default : JsonUtility.FromJson<T>(raw);
                    onSuccess?.Invoke(parsed);
                }
                catch (Exception ex)
                {
                    onError?.Invoke("Invalid server response: " + ex.Message);
                }
            }
        }
    }
}

