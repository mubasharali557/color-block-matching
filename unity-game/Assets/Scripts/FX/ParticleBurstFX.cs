using System.Collections;
using System.Collections.Generic;
using BlockBurst.Core;
using UnityEngine;
using UnityEngine.UI;

namespace BlockBurst.FX
{
    /// <summary>
    /// UI-space starburst sparkle particle spawner and tactile pop/shake tween helpers.
    /// Renders directly inside the Canvas over the 8x8 board for mobile-friendly performance.
    /// </summary>
    public sealed class ParticleBurstFX : MonoBehaviour
    {
        private readonly List<ParticleItem> _active = new List<ParticleItem>();
        private Sprite _sparkleSprite;
        private RectTransform _fxContainer;

        private sealed class ParticleItem
        {
            public RectTransform Rect;
            public Image Img;
            public Vector2 Vel;
            public float Life;
            public float MaxLife;
            public float Spin;
        }

        public void Initialize(RectTransform container)
        {
            _fxContainer = container;
            _sparkleSprite = GamePalette.LoadSprite("Art/icon_sparkle");
        }

        public void SpawnCellBurst(Vector2 localPos, BlockColor color, int count = 12)
        {
            if (_fxContainer == null) return;
            Color baseCol = GamePalette.GetBlockGlowColor(color);

            for (int i = 0; i < count; i++)
            {
                GameObject go = new GameObject("Sparkle", typeof(RectTransform), typeof(Image));
                go.transform.SetParent(_fxContainer, false);
                RectTransform rt = go.GetComponent<RectTransform>();
                rt.anchoredPosition = localPos + Random.insideUnitCircle * 14f;
                float size = Random.Range(14f, 30f);
                rt.sizeDelta = new Vector2(size, size);

                Image img = go.GetComponent<Image>();
                img.sprite = _sparkleSprite;
                img.raycastTarget = false;
                img.color = (i % 4 == 0) ? Color.white : Color.Lerp(baseCol, Color.white, Random.Range(0.05f, 0.35f));

                float angle = (Mathf.PI * 2f * i) / count + Random.Range(-0.28f, 0.28f);
                float speed = Random.Range(140f, 380f);
                _active.Add(new ParticleItem
                {
                    Rect = rt,
                    Img = img,
                    Vel = new Vector2(Mathf.Cos(angle) * speed, Mathf.Sin(angle) * speed + 70f),
                    Life = 0f,
                    MaxLife = Random.Range(0.45f, 0.8f),
                    Spin = Random.Range(-220f, 220f)
                });
            }
        }

        private void Update()
        {
            if (_active.Count == 0) return;
            float dt = Time.unscaledDeltaTime;

            for (int i = _active.Count - 1; i >= 0; i--)
            {
                ParticleItem p = _active[i];
                p.Life += dt;
                if (p.Life >= p.MaxLife)
                {
                    Destroy(p.Rect.gameObject);
                    _active.RemoveAt(i);
                    continue;
                }

                float t = p.Life / p.MaxLife;
                p.Vel.y -= 520f * dt;
                p.Vel *= 0.97f;
                p.Rect.anchoredPosition += p.Vel * dt;
                p.Rect.Rotate(0f, 0f, p.Spin * dt);
                float scale = 1f - t * 0.55f;
                p.Rect.localScale = new Vector3(scale, scale, 1f);

                Color c = p.Img.color;
                c.a = 1f - t * t;
                p.Img.color = c;
            }
        }

        public static IEnumerator PopScale(Transform target, float startScale = 0.65f, float duration = 0.2f)
        {
            if (target == null) yield break;
            float elapsed = 0f;
            while (elapsed < duration)
            {
                if (target == null) yield break;
                elapsed += Time.unscaledDeltaTime;
                float t = Mathf.Clamp01(elapsed / duration);
                float overshoot = Mathf.Sin(t * Mathf.PI * 0.85f) * 1.08f;
                float s = Mathf.Lerp(startScale, 1f, t) + (1f - t) * overshoot * 0.08f;
                target.localScale = new Vector3(s, s, 1f);
                yield return null;
            }
            if (target != null) target.localScale = Vector3.one;
        }

        public static IEnumerator ShakeRect(RectTransform target, float strength = 10f, float duration = 0.22f)
        {
            if (target == null) yield break;
            Vector2 origin = target.anchoredPosition;
            float elapsed = 0f;
            while (elapsed < duration)
            {
                if (target == null) yield break;
                elapsed += Time.unscaledDeltaTime;
                float decay = 1f - (elapsed / duration);
                target.anchoredPosition = origin + Random.insideUnitCircle * (strength * decay);
                yield return null;
            }
            if (target != null) target.anchoredPosition = origin;
        }
    }
}

