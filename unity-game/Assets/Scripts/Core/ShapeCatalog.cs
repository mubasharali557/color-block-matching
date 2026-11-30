using System;
using System.Collections.Generic;
using UnityEngine;

namespace BlockBurst.Core
{
    [Serializable]
    public struct CellOffset
    {
        public int Row;
        public int Col;

        public CellOffset(int row, int col)
        {
            Row = row;
            Col = col;
        }
    }

    public sealed class ShapeTemplate
    {
        public readonly string Id;
        public readonly string Name;
        public readonly int Weight;
        public readonly CellOffset[] Cells;
        public readonly int Rows;
        public readonly int Cols;

        public ShapeTemplate(string id, string name, int weight, params CellOffset[] cells)
        {
            Id = id;
            Name = name;
            Weight = weight;
            Cells = cells;
            int maxR = 0;
            int maxC = 0;
            foreach (CellOffset cell in cells)
            {
                if (cell.Row > maxR) maxR = cell.Row;
                if (cell.Col > maxC) maxC = cell.Col;
            }
            Rows = maxR + 1;
            Cols = maxC + 1;
        }
    }

    public sealed class PieceData
    {
        public readonly string Uid;
        public readonly ShapeTemplate Template;
        public readonly BlockColor Color;

        public PieceData(string uid, ShapeTemplate template, BlockColor color)
        {
            Uid = uid;
            Template = template;
            Color = color;
        }
    }

    public static class ShapeCatalog
    {
        public static readonly ShapeTemplate[] Templates =
        {
            new ShapeTemplate("dot1", "Single", 6, new CellOffset(0,0)),
            new ShapeTemplate("domino_h", "Domino H", 9, new CellOffset(0,0), new CellOffset(0,1)),
            new ShapeTemplate("domino_v", "Domino V", 9, new CellOffset(0,0), new CellOffset(1,0)),

            new ShapeTemplate("bar3_h", "Bar 3H", 10, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(0,2)),
            new ShapeTemplate("bar3_v", "Bar 3V", 10, new CellOffset(0,0), new CellOffset(1,0), new CellOffset(2,0)),
            new ShapeTemplate("bar4_h", "Bar 4H", 7, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(0,2), new CellOffset(0,3)),
            new ShapeTemplate("bar4_v", "Bar 4V", 7, new CellOffset(0,0), new CellOffset(1,0), new CellOffset(2,0), new CellOffset(3,0)),
            new ShapeTemplate("bar5_h", "Bar 5H", 4, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(0,2), new CellOffset(0,3), new CellOffset(0,4)),
            new ShapeTemplate("bar5_v", "Bar 5V", 4, new CellOffset(0,0), new CellOffset(1,0), new CellOffset(2,0), new CellOffset(3,0), new CellOffset(4,0)),

            new ShapeTemplate("sq2", "Square 2x2", 11, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(1,0), new CellOffset(1,1)),
            new ShapeTemplate("sq3", "Square 3x3", 4,
                new CellOffset(0,0), new CellOffset(0,1), new CellOffset(0,2),
                new CellOffset(1,0), new CellOffset(1,1), new CellOffset(1,2),
                new CellOffset(2,0), new CellOffset(2,1), new CellOffset(2,2)),

            new ShapeTemplate("corner_tl", "Corner TL", 8, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(1,0)),
            new ShapeTemplate("corner_tr", "Corner TR", 8, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(1,1)),
            new ShapeTemplate("corner_bl", "Corner BL", 8, new CellOffset(0,0), new CellOffset(1,0), new CellOffset(1,1)),
            new ShapeTemplate("corner_br", "Corner BR", 8, new CellOffset(0,1), new CellOffset(1,0), new CellOffset(1,1)),

            new ShapeTemplate("big_l_1", "Big L 1", 5, new CellOffset(0,0), new CellOffset(1,0), new CellOffset(2,0), new CellOffset(2,1), new CellOffset(2,2)),
            new ShapeTemplate("big_l_2", "Big L 2", 5, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(0,2), new CellOffset(1,0), new CellOffset(2,0)),
            new ShapeTemplate("big_l_3", "Big L 3", 5, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(0,2), new CellOffset(1,2), new CellOffset(2,2)),
            new ShapeTemplate("big_l_4", "Big L 4", 5, new CellOffset(0,2), new CellOffset(1,2), new CellOffset(2,0), new CellOffset(2,1), new CellOffset(2,2)),

            new ShapeTemplate("t_down", "T Down", 7, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(0,2), new CellOffset(1,1)),
            new ShapeTemplate("t_up", "T Up", 7, new CellOffset(0,1), new CellOffset(1,0), new CellOffset(1,1), new CellOffset(1,2)),
            new ShapeTemplate("t_right", "T Right", 6, new CellOffset(0,0), new CellOffset(1,0), new CellOffset(2,0), new CellOffset(1,1)),
            new ShapeTemplate("t_left", "T Left", 6, new CellOffset(0,1), new CellOffset(1,0), new CellOffset(1,1), new CellOffset(2,1)),

            new ShapeTemplate("l_1", "L Shape", 7, new CellOffset(0,0), new CellOffset(1,0), new CellOffset(2,0), new CellOffset(2,1)),
            new ShapeTemplate("l_2", "J Shape", 7, new CellOffset(0,1), new CellOffset(1,1), new CellOffset(2,0), new CellOffset(2,1)),
            new ShapeTemplate("l_3", "L Flat 1", 7, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(0,2), new CellOffset(1,0)),
            new ShapeTemplate("l_4", "L Flat 2", 7, new CellOffset(0,2), new CellOffset(1,0), new CellOffset(1,1), new CellOffset(1,2)),

            new ShapeTemplate("s_h", "S Shape", 5, new CellOffset(0,1), new CellOffset(0,2), new CellOffset(1,0), new CellOffset(1,1)),
            new ShapeTemplate("z_h", "Z Shape", 5, new CellOffset(0,0), new CellOffset(0,1), new CellOffset(1,1), new CellOffset(1,2))
        };

        public static ShapeTemplate PickWeighted(IReadOnlyList<ShapeTemplate> pool = null)
        {
            IReadOnlyList<ShapeTemplate> source = pool ?? Templates;
            int total = 0;
            for (int i = 0; i < source.Count; i++) total += source[i].Weight;
            int roll = UnityEngine.Random.Range(0, Mathf.Max(1, total));
            for (int i = 0; i < source.Count; i++)
            {
                roll -= source[i].Weight;
                if (roll < 0) return source[i];
            }
            return source[0];
        }

        public static IReadOnlyList<ShapeTemplate> GetPoolForLevel(int level)
        {
            if (level >= 3) return Templates;
            List<ShapeTemplate> list = new List<ShapeTemplate>();
            foreach (ShapeTemplate t in Templates)
            {
                if (level <= 1)
                {
                    if (t.Cells.Length <= 4 && !t.Id.StartsWith("s_") && !t.Id.StartsWith("z_"))
                        list.Add(t);
                }
                else
                {
                    if (t.Cells.Length <= 4 || t.Id.StartsWith("bar4"))
                        list.Add(t);
                }
            }
            return list.Count > 0 ? list : Templates;
        }

        public static ShapeTemplate RotateCW(ShapeTemplate shape)
        {
            CellOffset[] raw = new CellOffset[shape.Cells.Length];
            int minR = int.MaxValue;
            int minC = int.MaxValue;
            for (int i = 0; i < shape.Cells.Length; i++)
            {
                int nr = shape.Cells[i].Col;
                int nc = shape.Rows - 1 - shape.Cells[i].Row;
                raw[i] = new CellOffset(nr, nc);
                if (nr < minR) minR = nr;
                if (nc < minC) minC = nc;
            }
            for (int i = 0; i < raw.Length; i++)
                raw[i] = new CellOffset(raw[i].Row - minR, raw[i].Col - minC);

            return new ShapeTemplate(shape.Id, shape.Name, shape.Weight, raw);
        }
    }
}

