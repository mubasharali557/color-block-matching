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

