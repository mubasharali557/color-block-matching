using System.Collections.Generic;
using UnityEngine;

namespace BlockBurst.Core
{
    public enum BlockColor
    {
        Red = 0,
        Blue = 1,
        Green = 2,
        Yellow = 3,
        Orange = 4,
        Purple = 5
    }

    public enum BoardThemeId
    {
        Sapphire = 0,
        Cosmic = 1,
        Emerald = 2,
        Solar = 3
    }

    public enum NutId
    {
        SteelHex = 0,
        GoldHex = 1,
        Titanium = 2,
        PlasmaNut = 3
    }

    public enum BoltId
    {
        ChromeBolt = 0,
        BrassBolt = 1,
        CyberBolt = 2,
        RubyBolt = 3
    }

    /// <summary>
    /// Central color tokens and Nano Banana sprite loader shared across the Unity frontend and gameplay.
    /// Hex values are sampled directly from bg_gameplay.jpg and bg_frontpage.jpg.
    /// </summary>
    public static class GamePalette
    {
        public static readonly Color BgDeep = Hex("#070B1E");
        public static readonly Color BgSlate = Hex("#0F172A");
        public static readonly Color BoardInner = Hex("#141C34");
        public static readonly Color BoardCellEmpty = Hex("#1F2A48");
        public static readonly Color AccentGold = Hex("#FBCF38");
        public static readonly Color AccentCyan = Hex("#80F2FC");
        public static readonly Color PlayGreen = Hex("#20BF49");

        private static readonly Dictionary<string, Sprite> SpriteCache = new Dictionary<string, Sprite>();
        private static Sprite _whiteRoundedSprite;

        public static Color Hex(string hex)
        {
            if (ColorUtility.TryParseHtmlString(hex, out Color c))
                return c;
            return Color.white;
        }

        public static Color GetBlockGlowColor(BlockColor color)
        {
            switch (color)
            {
                case BlockColor.Red: return Hex("#E61C4E");
                case BlockColor.Blue: return Hex("#14B2FC");
                case BlockColor.Green: return Hex("#20BF49");
                case BlockColor.Yellow: return Hex("#FBCF38");
                case BlockColor.Orange: return Hex("#FA8A2A");
                case BlockColor.Purple: return Hex("#B054F5");
                default: return Color.white;
            }
        }

        public static string GetBlockResourceName(BlockColor color)
        {
            switch (color)
            {
                case BlockColor.Red: return "Art/block_red";
                case BlockColor.Blue: return "Art/block_blue";
                case BlockColor.Green: return "Art/block_green";
                case BlockColor.Yellow: return "Art/block_yellow";
                case BlockColor.Orange: return "Art/block_orange";
                case BlockColor.Purple: return "Art/block_purple";
                default: return "Art/block_blue";
            }
        }

        public static Color GetThemeFrameTint(BoardThemeId theme)
        {
            switch (theme)
            {
                case BoardThemeId.Cosmic: return Hex("#8E49EC");
                case BoardThemeId.Emerald: return Hex("#24B38A");
                case BoardThemeId.Solar: return Hex("#E89B24");
                default: return Hex("#6D8FD4");
            }
        }

        public static Color GetAvatarColor(string avatarId)
        {
            switch (avatarId)
            {
                case "gold": return Hex("#FBCF38");
                case "ruby": return Hex("#E61C4E");
                case "emerald": return Hex("#20BF49");
                case "amethyst": return Hex("#B054F5");
                case "orange": return Hex("#FA8A2A");
                default: return Hex("#14B2FC");
            }
        }

        public static Color GetNutColor(NutId nut)
        {
            switch (nut)
            {
                case NutId.GoldHex: return Hex("#FBCF38");
                case NutId.Titanium: return Hex("#80F2FC");
                case NutId.PlasmaNut: return Hex("#D896F8");
                default: return Hex("#9EB6DB");
            }
        }

        public static Color GetBoltColor(BoltId bolt)
        {
            switch (bolt)
            {
                case BoltId.BrassBolt: return Hex("#F59E0B");
                case BoltId.CyberBolt: return Hex("#26C6FF");
                case BoltId.RubyBolt: return Hex("#E61C4E");
                default: return Hex("#C6D9F5");
            }
        }

        public static string ThemeToApiId(BoardThemeId id)
        {
            switch (id)
            {
                case BoardThemeId.Cosmic: return "cosmic";
                case BoardThemeId.Emerald: return "emerald";
                case BoardThemeId.Solar: return "solar";
                default: return "sapphire";
            }
        }

        public static BoardThemeId ApiIdToTheme(string id)
        {
            switch (id)
            {
                case "cosmic": return BoardThemeId.Cosmic;
                case "emerald": return BoardThemeId.Emerald;
                case "solar": return BoardThemeId.Solar;
                default: return BoardThemeId.Sapphire;
            }
        }

        public static string NutToApiId(NutId id)
        {
            switch (id)
            {
                case NutId.GoldHex: return "gold_hex";
                case NutId.Titanium: return "titanium";
                case NutId.PlasmaNut: return "plasma_nut";
                default: return "steel_hex";
            }
        }

        public static NutId ApiIdToNut(string id)
        {
            switch (id)
            {
                case "gold_hex": return NutId.GoldHex;
                case "titanium": return NutId.Titanium;
                case "plasma_nut": return NutId.PlasmaNut;
                default: return NutId.SteelHex;
            }
        }

        public static string BoltToApiId(BoltId id)
        {
            switch (id)
            {
                case BoltId.BrassBolt: return "brass_bolt";
                case BoltId.CyberBolt: return "cyber_bolt";
                case BoltId.RubyBolt: return "ruby_bolt";
                default: return "chrome_bolt";
            }
        }

        public static BoltId ApiIdToBolt(string id)
        {
            switch (id)
            {
                case "brass_bolt": return BoltId.BrassBolt;
                case "cyber_bolt": return BoltId.CyberBolt;
                case "ruby_bolt": return BoltId.RubyBolt;
                default: return BoltId.ChromeBolt;
            }
        }

        public static Sprite LoadSprite(string resourcePath, Vector4? border = null)
        {
            string key = border.HasValue ? $"{resourcePath}_{border.Value}" : resourcePath;
            if (SpriteCache.TryGetValue(key, out Sprite cached) && cached != null)
                return cached;

            Sprite prebuilt = Resources.Load<Sprite>(resourcePath);
            if (prebuilt != null && !border.HasValue)
            {
                SpriteCache[key] = prebuilt;
                return prebuilt;
            }

            Texture2D tex = prebuilt != null ? prebuilt.texture : Resources.Load<Texture2D>(resourcePath);
            if (tex == null)
                return GetFallbackRoundedSprite();

            Vector4 slice = border ?? Vector4.zero;
            Sprite sprite = Sprite.Create(
                tex,
                new Rect(0, 0, tex.width, tex.height),
                new Vector2(0.5f, 0.5f),
                100f,
                0,
                SpriteMeshType.FullRect,
                slice
            );
            SpriteCache[key] = sprite;
            return sprite;
        }

        public static Sprite GetFallbackRoundedSprite()
        {
            if (_whiteRoundedSprite != null) return _whiteRoundedSprite;

            const int size = 64;
            const int radius = 12;
            Texture2D tex = new Texture2D(size, size, TextureFormat.RGBA32, false);
            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    int dx = Mathf.Max(0, Mathf.Max(radius - x, x - (size - 1 - radius)));
                    int dy = Mathf.Max(0, Mathf.Max(radius - y, y - (size - 1 - radius)));
                    float dist = Mathf.Sqrt(dx * dx + dy * dy);
                    float alpha = Mathf.Clamp01(radius + 0.5f - dist);
                    tex.SetPixel(x, y, new Color(1f, 1f, 1f, alpha));
                }
            }
            tex.Apply();
            _whiteRoundedSprite = Sprite.Create(
                tex,
                new Rect(0, 0, size, size),
                new Vector2(0.5f, 0.5f),
                100f,
                0,
                SpriteMeshType.FullRect,
                new Vector4(radius, radius, radius, radius)
            );
            return _whiteRoundedSprite;
        }
    }
}

