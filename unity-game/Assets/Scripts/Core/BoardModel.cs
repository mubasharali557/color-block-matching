using System;
using System.Collections.Generic;
using UnityEngine;

namespace BlockBurst.Core
{
    public struct ClearedCellInfo
    {
        public int Row;
        public int Col;
        public BlockColor Color;
    }

    public sealed class PlacementResult
    {
        public List<ClearedCellInfo> ClearedCells = new List<ClearedCellInfo>();
        public List<int> ClearedRows = new List<int>();
        public List<int> ClearedCols = new List<int>();
        public Dictionary<int, int> DroppedOffsets = new Dictionary<int, int>();
        public int PointsEarned;
        public int CoinsEarned;
        public int NextCombo;
    }

    public sealed class PlayerProgressData
    {
        public string AuthToken = "";
        public string UserId = "";
        public string PlayerName = "Player";
        public string Username = "player";
        public string Email = "";
        public string AvatarId = "cyan";

        public int HighScore;
        public int CurrentScore;
        public int Level = 1;
        public int Xp;
        public int Coins = 250;
        public int Hammers = 2;
        public int Refreshes = 2;
        public int DailyStreak;
        public string LastDailyClaimDate = "";
        public BoardThemeId ActiveTheme = BoardThemeId.Sapphire;
        public NutId EquippedNut = NutId.SteelHex;
        public BoltId EquippedBolt = BoltId.ChromeBolt;
        public bool SoundEnabled = true;
        public bool HapticsEnabled = true;
        public bool GhostPreview = true;
        public int UnlockedThemesMask = 1;
        public int UnlockedNutsMask = 1;
        public int UnlockedBoltsMask = 1;
        public int AchievementsCount;
        public int GamesPlayed;
        public int LinesClearedTotal;

        public bool IsLoggedIn => !string.IsNullOrEmpty(AuthToken) && !string.IsNullOrEmpty(UserId);

        public bool IsThemeUnlocked(BoardThemeId id) => (UnlockedThemesMask & (1 << (int)id)) != 0;
        public void UnlockTheme(BoardThemeId id) => UnlockedThemesMask |= (1 << (int)id);

        public bool IsNutUnlocked(NutId id) => (UnlockedNutsMask & (1 << (int)id)) != 0;
        public void UnlockNut(NutId id) => UnlockedNutsMask |= (1 << (int)id);

        public bool IsBoltUnlocked(BoltId id) => (UnlockedBoltsMask & (1 << (int)id)) != 0;
        public void UnlockBolt(BoltId id) => UnlockedBoltsMask |= (1 << (int)id);

        public string GetInitials()
        {
            if (string.IsNullOrWhiteSpace(PlayerName)) return "PL";
            string[] parts = PlayerName.Trim().Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
            if (parts.Length >= 2)
                return $"{char.ToUpperInvariant(parts[0][0])}{char.ToUpperInvariant(parts[1][0])}";
            return parts[0].Length >= 2
                ? parts[0].Substring(0, 2).ToUpperInvariant()
                : parts[0].ToUpperInvariant();
        }

        public static PlayerProgressData Load()
        {
            return new PlayerProgressData
            {
                AuthToken = PlayerPrefs.GetString("bb_auth_token", ""),
                UserId = PlayerPrefs.GetString("bb_user_id", ""),
                PlayerName = PlayerPrefs.GetString("bb_player_name", "Player"),
                Username = PlayerPrefs.GetString("bb_username", "player"),
                Email = PlayerPrefs.GetString("bb_email", ""),
                AvatarId = PlayerPrefs.GetString("bb_avatar_id", "cyan"),
                HighScore = PlayerPrefs.GetInt("bb_high_score", 0),
                CurrentScore = PlayerPrefs.GetInt("bb_current_score", 0),
                Level = Mathf.Max(1, PlayerPrefs.GetInt("bb_level", 1)),
                Xp = PlayerPrefs.GetInt("bb_xp", 0),
                Coins = PlayerPrefs.GetInt("bb_coins", 250),
                Hammers = PlayerPrefs.GetInt("bb_hammers", 2),
                Refreshes = PlayerPrefs.GetInt("bb_refreshes", 2),
                DailyStreak = PlayerPrefs.GetInt("bb_daily_streak", 0),
                LastDailyClaimDate = PlayerPrefs.GetString("bb_daily_date", ""),
                ActiveTheme = (BoardThemeId)PlayerPrefs.GetInt("bb_theme", 0),
                EquippedNut = (NutId)PlayerPrefs.GetInt("bb_equipped_nut", 0),
                EquippedBolt = (BoltId)PlayerPrefs.GetInt("bb_equipped_bolt", 0),
                SoundEnabled = PlayerPrefs.GetInt("bb_sound", 1) == 1,
                HapticsEnabled = PlayerPrefs.GetInt("bb_haptics", 1) == 1,
                GhostPreview = PlayerPrefs.GetInt("bb_ghost", 1) == 1,
                UnlockedThemesMask = Mathf.Max(1, PlayerPrefs.GetInt("bb_unlocked_themes", 1)),
                UnlockedNutsMask = Mathf.Max(1, PlayerPrefs.GetInt("bb_unlocked_nuts", 1)),
                UnlockedBoltsMask = Mathf.Max(1, PlayerPrefs.GetInt("bb_unlocked_bolts", 1)),
                AchievementsCount = PlayerPrefs.GetInt("bb_achievements_count", 0),
                GamesPlayed = PlayerPrefs.GetInt("bb_games_played", 0),
                LinesClearedTotal = PlayerPrefs.GetInt("bb_lines_total", 0)
            };
        }

        public void Save()
        {
            PlayerPrefs.SetString("bb_auth_token", AuthToken ?? "");
            PlayerPrefs.SetString("bb_user_id", UserId ?? "");
            PlayerPrefs.SetString("bb_player_name", PlayerName ?? "Player");
            PlayerPrefs.SetString("bb_username", Username ?? "player");
            PlayerPrefs.SetString("bb_email", Email ?? "");
            PlayerPrefs.SetString("bb_avatar_id", AvatarId ?? "cyan");
            PlayerPrefs.SetInt("bb_high_score", HighScore);
            PlayerPrefs.SetInt("bb_current_score", CurrentScore);
            PlayerPrefs.SetInt("bb_level", Level);
            PlayerPrefs.SetInt("bb_xp", Xp);
            PlayerPrefs.SetInt("bb_coins", Coins);
            PlayerPrefs.SetInt("bb_hammers", Hammers);
            PlayerPrefs.SetInt("bb_refreshes", Refreshes);
            PlayerPrefs.SetInt("bb_daily_streak", DailyStreak);
            PlayerPrefs.SetString("bb_daily_date", LastDailyClaimDate ?? "");
            PlayerPrefs.SetInt("bb_theme", (int)ActiveTheme);
            PlayerPrefs.SetInt("bb_equipped_nut", (int)EquippedNut);
            PlayerPrefs.SetInt("bb_equipped_bolt", (int)EquippedBolt);
            PlayerPrefs.SetInt("bb_sound", SoundEnabled ? 1 : 0);
            PlayerPrefs.SetInt("bb_haptics", HapticsEnabled ? 1 : 0);
            PlayerPrefs.SetInt("bb_ghost", GhostPreview ? 1 : 0);
            PlayerPrefs.SetInt("bb_unlocked_themes", UnlockedThemesMask);
            PlayerPrefs.SetInt("bb_unlocked_nuts", UnlockedNutsMask);
            PlayerPrefs.SetInt("bb_unlocked_bolts", UnlockedBoltsMask);
            PlayerPrefs.SetInt("bb_achievements_count", AchievementsCount);
            PlayerPrefs.SetInt("bb_games_played", GamesPlayed);
            PlayerPrefs.SetInt("bb_lines_total", LinesClearedTotal);
            PlayerPrefs.Save();
        }

        public void ResetProgress()
        {
            HighScore = 0;
            CurrentScore = 0;
            Level = 1;
            Xp = 0;
            Save();
        }

        public void ClearSession()
        {
            AuthToken = "";
            UserId = "";
            PlayerName = "Player";
            Username = "player";
            Email = "";
            AvatarId = "cyan";
            HighScore = 0;
            CurrentScore = 0;
            Level = 1;
            Xp = 0;
            Coins = 250;
            Hammers = 2;
            Refreshes = 2;
            DailyStreak = 0;
            LastDailyClaimDate = "";
            ActiveTheme = BoardThemeId.Sapphire;
            EquippedNut = NutId.SteelHex;
            EquippedBolt = BoltId.ChromeBolt;
            UnlockedThemesMask = 1;
            UnlockedNutsMask = 1;
            UnlockedBoltsMask = 1;
            AchievementsCount = 0;
            GamesPlayed = 0;
            LinesClearedTotal = 0;
            Save();
        }
    }

    public sealed class BoardModel
    {
        public const int Size = 8;
        public readonly BlockColor?[,] Grid = new BlockColor?[Size, Size];
        private int _pieceCounter;

        public void ClearBoard()
        {
            for (int r = 0; r < Size; r++)
                for (int c = 0; c < Size; c++)
                    Grid[r, c] = null;
        }

        public static float GetFallSpeedForLevel(int level)
        {
            return Mathf.Min(4.6f, 1.35f + Mathf.Max(0, level - 1) * 0.28f);
        }

        public bool CanPlace(ShapeTemplate shape, int anchorRow, int anchorCol)
        {
            foreach (CellOffset cell in shape.Cells)
            {
                int r = anchorRow + cell.Row;
                int c = anchorCol + cell.Col;
                if (r < 0 || r >= Size || c < 0 || c >= Size) return false;
                if (Grid[r, c].HasValue) return false;
            }
            return true;
        }

        public int ComputeLandingRowFrom(ShapeTemplate shape, int startRow, int anchorCol)
        {
            if (!CanPlace(shape, startRow, anchorCol)) return -1;
            int r = startRow;
            while (r + shape.Rows < Size && CanPlace(shape, r + 1, anchorCol))
                r++;
            return r;
        }

        public int ComputeGravityDropRow(ShapeTemplate shape, int anchorCol)
        {
            return ComputeLandingRowFrom(shape, 0, anchorCol);
        }

        public bool TryRotateFallingPiece(ShapeTemplate shape, int row, int col, out ShapeTemplate rotated, out int kickedCol)
        {
            rotated = ShapeCatalog.RotateCW(shape);
            int[] kicks = { 0, -1, 1, -2, 2 };
            foreach (int dc in kicks)
            {
                if (CanPlace(rotated, row, col + dc))
                {
                    kickedCol = col + dc;
                    return true;
                }
            }
            kickedCol = col;
            return false;
        }

        public bool HasStackReachedTop()
        {
            for (int c = 0; c < Size; c++)
                if (Grid[0, c].HasValue) return true;
            return false;
        }

        private bool HasSpawnHeadroom(ShapeTemplate shape, int col)
        {
            return CanPlace(shape, 0, col) && (shape.Rows >= Size || CanPlace(shape, 1, col));
        }

        public int FindSpawnCol(ShapeTemplate shape)
        {
            int center = Mathf.Clamp((Size - shape.Cols) / 2, 0, Size - shape.Cols);
            if (HasSpawnHeadroom(shape, center)) return center;
            for (int offset = 1; offset < Size; offset++)
            {
                if (center - offset >= 0 && HasSpawnHeadroom(shape, center - offset)) return center - offset;
                if (center + offset <= Size - shape.Cols && HasSpawnHeadroom(shape, center + offset)) return center + offset;
            }

            if (CanPlace(shape, 0, center)) return center;
            for (int offset = 1; offset < Size; offset++)
            {
                if (center - offset >= 0 && CanPlace(shape, 0, center - offset)) return center - offset;
                if (center + offset <= Size - shape.Cols && CanPlace(shape, 0, center + offset)) return center + offset;
            }
            return -1;
        }

        public bool CanFitAnywhere(ShapeTemplate shape)
        {
            for (int c = 0; c <= Size - shape.Cols; c++)
                if (ComputeGravityDropRow(shape, c) >= 0) return true;
            return false;
        }

        public int PreviewLandingFrom(ShapeTemplate shape, int currentRow, int anchorCol, List<int> clearedRows, List<int> clearedCols)
        {
            clearedRows.Clear();
            clearedCols.Clear();
            int clampedCol = Mathf.Clamp(anchorCol, 0, Size - shape.Cols);
            int dropRow = ComputeLandingRowFrom(shape, currentRow, clampedCol);
            if (dropRow < 0) return -1;

            BlockColor?[,] sim = (BlockColor?[,])Grid.Clone();
            foreach (CellOffset cell in shape.Cells)
                sim[dropRow + cell.Row, clampedCol + cell.Col] = BlockColor.Blue;

            FindCompletedLines(sim, clearedRows, clearedCols);
            return dropRow;
        }

        public int LandPieceAtDropRow(PieceData piece, int dropRow, int anchorCol, List<int> fullRows, List<int> fullCols)
        {
            foreach (CellOffset cell in piece.Template.Cells)
                Grid[dropRow + cell.Row, anchorCol + cell.Col] = piece.Color;

            FindCompletedLines(fullRows, fullCols);
            return piece.Template.Cells.Length * 10;
        }

        public void FindCompletedLines(List<int> fullRows, List<int> fullCols)
        {
            FindCompletedLines(Grid, fullRows, fullCols);
        }

        public PlacementResult ClearLinesAndCascade(List<int> fullRows, List<int> fullCols, int currentCombo)
        {
            PlacementResult result = new PlacementResult();
            result.ClearedRows.AddRange(fullRows);
            result.ClearedCols.AddRange(fullCols);

            int linesCleared = fullRows.Count + fullCols.Count;
            result.NextCombo = linesCleared > 0 ? currentCombo + 1 : 0;

            HashSet<int> seen = new HashSet<int>();
            foreach (int r in fullRows)
            {
                for (int c = 0; c < Size; c++)
                {
                    int key = r * Size + c;
                    if (seen.Add(key) && Grid[r, c].HasValue)
                        result.ClearedCells.Add(new ClearedCellInfo { Row = r, Col = c, Color = Grid[r, c].Value });
                }
            }

            foreach (int c in fullCols)
            {
                for (int r = 0; r < Size; r++)
                {
                    int key = r * Size + c;
                    if (seen.Add(key) && Grid[r, c].HasValue)
                        result.ClearedCells.Add(new ClearedCellInfo { Row = r, Col = c, Color = Grid[r, c].Value });
                }
            }

            foreach (ClearedCellInfo cleared in result.ClearedCells)
                Grid[cleared.Row, cleared.Col] = null;

            ApplyGravityCascade(result.DroppedOffsets);

            int lineBonus = linesCleared > 0 ? linesCleared * linesCleared * 100 : 0;
            int comboBonus = (linesCleared > 0 && result.NextCombo > 1) ? (result.NextCombo - 1) * 75 : 0;
            result.PointsEarned = lineBonus + comboBonus;
            result.CoinsEarned = linesCleared > 0 ? linesCleared * 5 + (result.NextCombo > 1 ? 5 : 0) : 0;
            return result;
        }

        public bool ApplyGravityCascade(Dictionary<int, int> droppedOffsets)
        {
            droppedOffsets?.Clear();
            bool moved = false;

            for (int c = 0; c < Size; c++)
            {
                int writeRow = Size - 1;
                for (int r = Size - 1; r >= 0; r--)
                {
                    if (Grid[r, c].HasValue)
                    {
                        BlockColor val = Grid[r, c].Value;
                        Grid[r, c] = null;
                        Grid[writeRow, c] = val;
                        int delta = writeRow - r;
                        if (delta > 0)
                        {
                            moved = true;
                            if (droppedOffsets != null)
                                droppedOffsets[writeRow * Size + c] = delta;
                        }
                        writeRow--;
                    }
                }
            }
            return moved;
        }

        public List<ClearedCellInfo> ApplyHammerSmash(int centerRow, int centerCol, Dictionary<int, int> droppedOffsets)
        {
            List<ClearedCellInfo> smashed = new List<ClearedCellInfo>();
            for (int dr = -1; dr <= 1; dr++)
            {
                for (int dc = -1; dc <= 1; dc++)
                {
                    int r = centerRow + dr;
                    int c = centerCol + dc;
                    if (r >= 0 && r < Size && c >= 0 && c < Size && Grid[r, c].HasValue)
                    {
                        smashed.Add(new ClearedCellInfo { Row = r, Col = c, Color = Grid[r, c].Value });
                        Grid[r, c] = null;
                    }
                }
            }
            ApplyGravityCascade(droppedOffsets);
            return smashed;
        }

        public PieceData GenerateSingleQueuePiece(int level, BlockColor? excludeColor = null)
        {
            IReadOnlyList<ShapeTemplate> pool = ShapeCatalog.GetPoolForLevel(level);
            List<BlockColor> colorPool = new List<BlockColor>
            {
                BlockColor.Red, BlockColor.Blue, BlockColor.Green,
                BlockColor.Yellow, BlockColor.Orange, BlockColor.Purple
            };
            if (excludeColor.HasValue) colorPool.Remove(excludeColor.Value);
            BlockColor col = colorPool[UnityEngine.Random.Range(0, colorPool.Count)];

            _pieceCounter++;
            ShapeTemplate candidate = ShapeCatalog.PickWeighted(pool);
            if (!CanFitAnywhere(candidate))
            {
                List<ShapeTemplate> fitting = new List<ShapeTemplate>();
                foreach (ShapeTemplate t in pool)
                    if (CanFitAnywhere(t)) fitting.Add(t);
                if (fitting.Count > 0) candidate = ShapeCatalog.PickWeighted(fitting);
            }
            return new PieceData($"p_{_pieceCounter}", candidate, col);
        }

        public PieceData[] GenerateQueue(int level)
        {
            PieceData[] q = new PieceData[3];
            BlockColor? prev = null;
            for (int i = 0; i < 3; i++)
            {
                q[i] = GenerateSingleQueuePiece(level, prev);
                prev = q[i].Color;
            }
            return q;
        }

        public static int XpRequiredForLevel(int level) => 600 + (level - 1) * 250;

        private static void FindCompletedLines(BlockColor?[,] target, List<int> fullRows, List<int> fullCols)
        {
            fullRows.Clear();
            fullCols.Clear();

            for (int r = 0; r < Size; r++)
            {
                bool full = true;
                for (int c = 0; c < Size; c++)
                {
                    if (!target[r, c].HasValue) { full = false; break; }
                }
                if (full) fullRows.Add(r);
            }

            for (int c = 0; c < Size; c++)
            {
                bool full = true;
                for (int r = 0; r < Size; r++)
                {
                    if (!target[r, c].HasValue) { full = false; break; }
                }
                if (full) fullCols.Add(c);
            }
        }
    }
}
