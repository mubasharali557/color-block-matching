using System;
using BlockBurst.Core;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace BlockBurst.Gameplay
{
    public sealed class PieceTraySlot : MonoBehaviour, IBeginDragHandler, IDragHandler, IEndDragHandler, IPointerClickHandler
    {
        public int SlotIndex { get; private set; }
        public PieceData Piece { get; private set; }

        private RectTransform _miniRoot;
        private Image _selectionBg;
        private bool _isDragging;

        public event Action<PieceTraySlot, PointerEventData> OnDragStarted;
        public event Action<PieceTraySlot, PointerEventData> OnDragging;
        public event Action<PieceTraySlot, PointerEventData> OnDragEnded;
        public event Action<PieceTraySlot> OnSlotClicked;

        public void Initialize(int index, Image selectionBg, RectTransform miniRoot)
        {
            SlotIndex = index;
            _selectionBg = selectionBg;
            _miniRoot = miniRoot;
        }

        public void SetPiece(PieceData piece)
        {
            Piece = piece;
            for (int i = _miniRoot.childCount - 1; i >= 0; i--)
                Destroy(_miniRoot.GetChild(i).gameObject);

            if (piece == null)
            {
                SetSelected(false);
                return;
            }

            Sprite sp = GamePalette.LoadSprite(GamePalette.GetBlockResourceName(piece.Color));
            int maxDim = Mathf.Max(piece.Template.Rows, piece.Template.Cols);
            float cellSize = maxDim >= 5 ? 30f : maxDim >= 4 ? 36f : maxDim == 3 ? 44f : 56f;
            float offsetX = (piece.Template.Cols - 1) * 0.5f;
            float offsetY = (piece.Template.Rows - 1) * 0.5f;

            foreach (CellOffset cell in piece.Template.Cells)
            {
                GameObject go = new GameObject("MiniCell", typeof(RectTransform), typeof(Image));
                go.transform.SetParent(_miniRoot, false);
                RectTransform rt = go.GetComponent<RectTransform>();
                rt.anchoredPosition = new Vector2((cell.Col - offsetX) * cellSize, -(cell.Row - offsetY) * cellSize);
                rt.sizeDelta = new Vector2(cellSize - 3f, cellSize - 3f);

                Image img = go.GetComponent<Image>();
                img.sprite = sp;
                img.raycastTarget = false;
            }
        }

        public void SetHiddenForDrag(bool hidden)
        {
            if (_miniRoot != null) _miniRoot.gameObject.SetActive(!hidden);
        }

        public void SetSelected(bool selected)
        {
            if (_selectionBg != null)
                _selectionBg.color = selected ? new Color(0.5f, 0.95f, 1f, 0.22f) : new Color(1f, 1f, 1f, 0.03f);
        }

        public void OnBeginDrag(PointerEventData eventData)
        {
            if (Piece == null) return;
            _isDragging = true;
            SetHiddenForDrag(true);
            OnDragStarted?.Invoke(this, eventData);
        }

        public void OnDrag(PointerEventData eventData)
        {
            if (!_isDragging || Piece == null) return;
            OnDragging?.Invoke(this, eventData);
        }

        public void OnEndDrag(PointerEventData eventData)
        {
            if (!_isDragging) return;
            _isDragging = false;
            SetHiddenForDrag(false);
            OnDragEnded?.Invoke(this, eventData);
        }

        public void OnPointerClick(PointerEventData eventData)
        {
            if (Piece == null || _isDragging) return;
            OnSlotClicked?.Invoke(this);
        }
    }
}

