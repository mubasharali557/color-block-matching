using System.Collections;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace BlockBurst.UI
{
    public sealed class ButtonBounce : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        private Vector3 _baseScale = Vector3.one;

        private void Awake() => _baseScale = transform.localScale;
        public void OnPointerDown(PointerEventData eventData) => transform.localScale = _baseScale * 0.93f;
        public void OnPointerUp(PointerEventData eventData) => transform.localScale = _baseScale;
        public void OnPointerExit(PointerEventData eventData) => transform.localScale = _baseScale;
    }

    public static class UIBuilderHelper
    {
        private static Font _cachedFont;

        public static Font GetFont()
        {
            if (_cachedFont != null) return _cachedFont;
            _cachedFont = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            if (_cachedFont == null)
                _cachedFont = Resources.GetBuiltinResource<Font>("Arial.ttf");
            return _cachedFont;
        }

        public static RectTransform CreateRect(string name, Transform parent, Vector2 anchorMin, Vector2 anchorMax, Vector2 anchoredPos, Vector2 sizeDelta)
        {
            GameObject go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, false);
            RectTransform rt = go.GetComponent<RectTransform>();
            rt.anchorMin = anchorMin;
            rt.anchorMax = anchorMax;
            rt.anchoredPosition = anchoredPos;
            rt.sizeDelta = sizeDelta;
            return rt;
        }

        public static RectTransform CreateStretch(string name, Transform parent, float left = 0, float right = 0, float top = 0, float bottom = 0)
        {
            GameObject go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, false);
            RectTransform rt = go.GetComponent<RectTransform>();
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = new Vector2(left, bottom);
            rt.offsetMax = new Vector2(-right, -top);
            return rt;
        }

        public static Image CreateImage(string name, Transform parent, Sprite sprite, Color tint, Image.Type imageType = Image.Type.Simple, bool raycast = false)
        {
            GameObject go = new GameObject(name, typeof(RectTransform), typeof(Image));
            go.transform.SetParent(parent, false);
            Image img = go.GetComponent<Image>();
            img.sprite = sprite;
            img.color = tint;
            img.type = imageType;
            img.raycastTarget = raycast;
            return img;
        }

        public static Image CreateBackgroundCover(string name, Transform parent, string resourcePath)
        {
            GameObject go = new GameObject(name, typeof(RectTransform), typeof(Image), typeof(AspectRatioFitter));
            go.transform.SetParent(parent, false);
            RectTransform rt = go.GetComponent<RectTransform>();
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;

            Image img = go.GetComponent<Image>();
            Sprite sp = BlockBurst.Core.GamePalette.LoadSprite(resourcePath);
            img.sprite = sp;
            img.raycastTarget = false;

            AspectRatioFitter fitter = go.GetComponent<AspectRatioFitter>();
            fitter.aspectMode = AspectRatioFitter.AspectMode.EnvelopeParent;
            fitter.aspectRatio = sp != null && sp.rect.height > 0 ? (sp.rect.width / sp.rect.height) : (9f / 16f);
            return img;
        }

        public static Text CreateLabel(
            string name,
            Transform parent,
            string text,
            int fontSize,
            Color color,
            TextAnchor alignment = TextAnchor.MiddleCenter,
            FontStyle style = FontStyle.Bold,
            bool addOutline = true)
        {
            GameObject go = new GameObject(name, typeof(RectTransform), typeof(Text));
            go.transform.SetParent(parent, false);
            Text txt = go.GetComponent<Text>();
            txt.font = GetFont();
            txt.text = text;
            txt.fontSize = fontSize;
            txt.color = color;
            txt.alignment = alignment;
            txt.fontStyle = style;
            txt.raycastTarget = false;
            txt.horizontalOverflow = HorizontalWrapMode.Overflow;
            txt.verticalOverflow = VerticalWrapMode.Overflow;

            if (addOutline)
            {
                Outline outline = go.AddComponent<Outline>();
                outline.effectColor = new Color(0.03f, 0.06f, 0.16f, 0.96f);
                outline.effectDistance = new Vector2(2.5f, -2.5f);

                Shadow shadow = go.AddComponent<Shadow>();
                shadow.effectColor = new Color(0f, 0f, 0f, 0.55f);
                shadow.effectDistance = new Vector2(0f, -4f);
            }
            return txt;
        }

        public static Button CreateButton(
            string name,
            Transform parent,
            Sprite bgSprite,
            Color bgTint,
            Vector2 anchoredPos,
            Vector2 size,
            Image.Type imageType = Image.Type.Sliced)
        {
            GameObject go = new GameObject(name, typeof(RectTransform), typeof(Image), typeof(Button), typeof(ButtonBounce));
            go.transform.SetParent(parent, false);
            RectTransform rt = go.GetComponent<RectTransform>();
            rt.anchoredPosition = anchoredPos;
            rt.sizeDelta = size;

            Image img = go.GetComponent<Image>();
            img.sprite = bgSprite;
            img.color = bgTint;
            img.type = imageType;

            Button btn = go.GetComponent<Button>();
            btn.targetGraphic = img;
            return btn;
        }

        public static IEnumerator BobRoutine(RectTransform target, float amplitude, float speed, float phaseOffset, float baseRotation)
        {
            if (target == null) yield break;
            Vector2 origin = target.anchoredPosition;
            while (target != null)
            {
                float t = Time.unscaledTime * speed + phaseOffset;
                target.anchoredPosition = origin + new Vector2(0f, Mathf.Sin(t) * amplitude);
                target.localRotation = Quaternion.Euler(0f, 0f, baseRotation + Mathf.Cos(t * 0.7f) * 3f);
                yield return null;
            }
        }
    }
}

