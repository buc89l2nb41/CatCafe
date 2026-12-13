# 골목 고양이 찻집 — 그림 정리 도구
# inbox/art (원본, 고치지 않음) → game/art (게임이 쓰는 그림) + game/art/meta.json
# 사용: powershell -ExecutionPolicy Bypass -File tools/art-build.ps1
# 하는 일
#  1. 가짜 바둑판 배경·점선 테두리 지우기 (그림 가장자리에서부터 회색/흰색/검정만 채워 지움)
#  2. 내용만 남게 자르기. 고양이·손님 겹침 그림은 같은 자세끼리 같은 자리로 자름 (겹쳐야 하니까)
#  3. 고양이 몸은 회색으로 (게임이 털색을 칠함), 얼굴 층의 주황 자국 지우기, 무늬 층의 가는 선 지우기
#  4. 크기 줄이기 (휴대폰용). 장면 그림은 JPG
#  4-1. 1차 가구 중 바닥판(마름모 받침)을 같이 그려 온 그림은 바닥판을 지움 (목록은 아래 StripSlab 부르는 곳)
#  5. meta.json: 그림마다 크기, 칸 수, 바닥판(있으면) 폭과 가운데
param([string]$Src = "$PSScriptRoot\..\inbox\art", [string]$Dst = "$PSScriptRoot\..\game\art")
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

public class Img {
  public int W, H; public int[] P; // ARGB
  public static Img Load(string path) {
    using (var b0 = new Bitmap(path)) {
      var b = new Bitmap(b0.Width, b0.Height, PixelFormat.Format32bppArgb);
      using (var g = Graphics.FromImage(b)) { g.CompositingMode = CompositingMode.SourceCopy; g.DrawImage(b0, 0, 0, b0.Width, b0.Height); }
      var im = new Img { W = b.Width, H = b.Height, P = new int[b.Width * b.Height] };
      var d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      System.Runtime.InteropServices.Marshal.Copy(d.Scan0, im.P, 0, im.P.Length);
      b.UnlockBits(d); b.Dispose();
      return im;
    }
  }
  public Bitmap ToBitmap() {
    var b = new Bitmap(W, H, PixelFormat.Format32bppArgb);
    var d = b.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
    System.Runtime.InteropServices.Marshal.Copy(P, 0, d.Scan0, P.Length);
    b.UnlockBits(d); return b;
  }
  public static int A(int p) { return (p >> 24) & 255; }
  public static int R(int p) { return (p >> 16) & 255; }
  public static int G(int p) { return (p >> 8) & 255; }
  public static int B(int p) { return p & 255; }
}

public class Builder {
  public StringBuilder Log = new StringBuilder();
  static bool BgLike(int p) {
    int a = Img.A(p); if (a < 24) return true;
    int r = Img.R(p), g = Img.G(p), b = Img.B(p);
    int mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
    double chroma = (mx - mn) / 255.0, L = (mx + mn) / 510.0;
    return chroma < 0.10 && (L > 0.70 || mx < 48);
  }
  static bool LightFringe(int p) {
    int r = Img.R(p), g = Img.G(p), b = Img.B(p);
    int mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
    return (mx - mn) < 22 && (mx + mn) / 510.0 > 0.80;
  }
  static bool GreenKey(int p) { int r = Img.R(p), g = Img.G(p), b = Img.B(p); return g > 180 && r < 120 && b < 120; }

  // 가장자리 바깥 2px 이 대부분 불투명이면 '그려 넣은 배경'으로 봄
  public static double EdgeOpaque(Img im) {
    int opaque = 0, n = 0, band = Math.Max(2, Math.Min(im.W, im.H) / 40);
    for (int y = 0; y < im.H; y++) for (int x = 0; x < im.W; x++) {
      if (x >= band && x < im.W - band && y >= band && y < im.H - band) continue;
      n++; if (Img.A(im.P[y * im.W + x]) > 200) opaque++;
    }
    return n == 0 ? 0 : (double)opaque / n;
  }
  public static bool HasPaintedBg(Img im) { return EdgeOpaque(im) > 0.2; }
  public static int ClearBg(Img im) {
    int W = im.W, H = im.H; var seen = new bool[W * H]; var q = new Queue<int>();
    bool green = false; int gk = 0; for (int x = 0; x < W; x++) if (GreenKey(im.P[x])) gk++; if (gk > W / 2) green = true;
    Func<int, bool> bg = p => green ? (GreenKey(p) || Img.A(p) < 24) : BgLike(p);
    Action<int> push = i => { if (!seen[i] && bg(im.P[i])) { seen[i] = true; q.Enqueue(i); } };
    for (int x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
    for (int y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    int removed = 0;
    while (q.Count > 0) {
      int i = q.Dequeue(); im.P[i] = 0; removed++;
      int x = i % W, y = i / W;
      if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (y > 0) push(i - W); if (y < H - 1) push(i + W);
    }
    // 밝은 회색 테두리 찌꺼기 두 번 깎기
    for (int it = 0; it < 2; it++) {
      var kill = new List<int>();
      for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) {
        int i = y * W + x; int p = im.P[i]; if (Img.A(p) == 0) continue;
        bool edge = Img.A(im.P[i - 1]) == 0 || Img.A(im.P[i + 1]) == 0 || Img.A(im.P[i - W]) == 0 || Img.A(im.P[i + W]) == 0;
        if (edge && (green ? GreenKey(p) : LightFringe(p))) kill.Add(i);
      }
      foreach (var i in kill) im.P[i] = 0;
    }
    return removed;
  }
  public static Rectangle BBox(Img im) {
    int x0 = im.W, y0 = im.H, x1 = -1, y1 = -1;
    for (int y = 0; y < im.H; y++) for (int x = 0; x < im.W; x++) if (Img.A(im.P[y * im.W + x]) > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return new Rectangle(0, 0, im.W, im.H);
    return Rectangle.FromLTRB(x0, y0, x1 + 1, y1 + 1);
  }
  public static Img Crop(Img im, Rectangle r) {
    r.Intersect(new Rectangle(0, 0, im.W, im.H));
    var o = new Img { W = r.Width, H = r.Height, P = new int[r.Width * r.Height] };
    for (int y = 0; y < r.Height; y++) Array.Copy(im.P, (r.Y + y) * im.W + r.X, o.P, y * r.Width, r.Width);
    return o;
  }
  // 고양이 몸: 밝기만 남긴 회색, 밝은 쪽이 거의 흰색이 되게
  public static void Grayish(Img im) {
    var ls = new List<int>();
    for (int i = 0; i < im.P.Length; i++) { int p = im.P[i]; if (Img.A(p) > 200) ls.Add((Img.R(p) * 30 + Img.G(p) * 59 + Img.B(p) * 11) / 100); }
    if (ls.Count == 0) return; ls.Sort(); int hi = Math.Max(1, ls[(int)(ls.Count * 0.85)]);
    for (int i = 0; i < im.P.Length; i++) {
      int p = im.P[i]; int a = Img.A(p); if (a == 0) continue;
      int l = (Img.R(p) * 30 + Img.G(p) * 59 + Img.B(p) * 11) / 100;
      int v = Math.Min(255, l * 244 / hi);
      im.P[i] = (a << 24) | (v << 16) | (v << 8) | v;
    }
  }
  // 얼굴 층: 주황·노랑 계열 자국 지우기 (눈·코·볼터치·입만 남김)
  public static void FaceClean(Img im) {
    for (int i = 0; i < im.P.Length; i++) {
      int p = im.P[i]; if (Img.A(p) == 0) continue;
      double r = Img.R(p) / 255.0, g = Img.G(p) / 255.0, b = Img.B(p) / 255.0;
      double mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b)), c = mx - mn;
      if (c < 0.18) continue;
      double h; if (mx == r) h = 60 * (((g - b) / c) % 6); else if (mx == g) h = 60 * ((b - r) / c + 2); else h = 60 * ((r - g) / c + 4); if (h < 0) h += 360;
      if (h >= 18 && h <= 75 && mx > 0.45) im.P[i] = 0;
    }
  }
  // 무늬 층: 가는 선(외곽선)은 지우고 넓은 면만 남김
  public static void PatternOpen(Img im, int rad) {
    int W = im.W, H = im.H; var m = new bool[W * H];
    for (int i = 0; i < m.Length; i++) m[i] = Img.A(im.P[i]) > 90;
    var e = Morph(m, W, H, rad, true); var o = Morph(e, W, H, rad, false);
    for (int i = 0; i < m.Length; i++) { if (!o[i]) im.P[i] = 0; else { int a = Img.A(im.P[i]); im.P[i] = (a << 24) | 0x202020; } }
  }
  // 무늬 층: 몸의 외곽선(어두운 선) 근처와 몸 바깥은 지우고, 남은 면만 (어긋남 r px 허용)
  public static void PatternClean(Img pat, Img body, int r) {
    int W = pat.W, H = pat.H; var line = new bool[W * H]; var inside = new bool[W * H];
    for (int i = 0; i < line.Length; i++) {
      int p = body.P[i]; int a = Img.A(p); int l = (Img.R(p) * 30 + Img.G(p) * 59 + Img.B(p) * 11) / 100;
      line[i] = a > 100 && l < 135; inside[i] = a > 60;
    }
    var lineD = Morph(line, W, H, r, false); var insideE = Morph(inside, W, H, 1, true);
    var m = new bool[W * H];
    for (int i = 0; i < m.Length; i++) m[i] = Img.A(pat.P[i]) > 90 && !lineD[i] && insideE[i];
    var o = Morph(Morph(m, W, H, 1, true), W, H, 1, false);
    for (int i = 0; i < m.Length; i++) { if (!o[i]) pat.P[i] = 0; else { int a = Img.A(pat.P[i]); pat.P[i] = (a << 24) | 0x202020; } }
  }
  static bool[] Morph(bool[] m, int W, int H, int r, bool erode) {
    var t = new bool[W * H]; var o = new bool[W * H];
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      bool v = erode; for (int k = -r; k <= r; k++) { int xx = x + k; bool s = xx >= 0 && xx < W && m[y * W + xx]; if (erode ? !s : s) { v = !erode; break; } } t[y * W + x] = v; }
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      bool v = erode; for (int k = -r; k <= r; k++) { int yy = y + k; bool s = yy >= 0 && yy < H && t[yy * W + x]; if (erode ? !s : s) { v = !erode; break; } } o[y * W + x] = v; }
    return o;
  }
  public static Bitmap Resize(Img im, int w, int h) {
    using (var src = im.ToBitmap()) {
      var dst = new Bitmap(w, h, PixelFormat.Format32bppPArgb);
      using (var g = Graphics.FromImage(dst)) using (var at = new ImageAttributes()) {
        at.SetWrapMode(WrapMode.TileFlipXY);
        g.CompositingMode = CompositingMode.SourceCopy; g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality; g.SmoothingMode = SmoothingMode.HighQuality;
        g.DrawImage(src, new Rectangle(0, 0, w, h), 0, 0, im.W, im.H, GraphicsUnit.Pixel, at);
      }
      return dst;
    }
  }
  // 머리: 위쪽 40% 줄 중 가장 넓은 줄의 가운데와 폭, 맨 위 줄
  public static int[] Head(Img im) {
    int top = -1, bestW = 0, bestC = 0;
    for (int y = 0; y < im.H * 0.5; y++) {
      int l = -1, r = -1;
      for (int x = 0; x < im.W; x++) if (Img.A(im.P[y * im.W + x]) > 100) { if (l < 0) l = x; r = x; }
      if (l < 0) continue; if (top < 0) top = y;
      int w = r - l + 1;
      if (w > bestW) { bestW = w; bestC = (l + r) / 2; }
      // 동그란 머리: 맨 위에서 반지름만큼 내려온 줄의 폭이 지름. (내려온 거리 × 2 ≥ 폭) 이 되는 첫 줄에서 멈춤
      if ((y - top) * 2 >= w) { bestW = w; bestC = (l + r) / 2; break; }
    }
    return new int[] { bestC, Math.Max(0, top), bestW };
  }
  // 머리카락 그림의 흰 얼굴 자리 지우기 (머리색을 곱해 칠할 때 얼굴까지 물들지 않게)
  public static void HairFaceClear(Img im) {
    for (int i = 0; i < im.P.Length; i++) {
      int p = im.P[i]; if (Img.A(p) == 0) continue;
      int r = Img.R(p), g = Img.G(p), b = Img.B(p);
      int mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
      if (mn > 228 && mx - mn < 16) im.P[i] = 0;
    }
  }
  // 머리카락 그림의 얼굴 구멍: 35~75% 높이 줄에서 양쪽이 막힌 가장 넓은 빈 구간
  public static int[] Hole(Img im) {
    int bestW = 0, bestC = 0, top = -1;
    for (int y = (int)(im.H * 0.2); y < im.H * 0.75; y++) {
      int l = -1, r = -1;
      for (int x = 0; x < im.W; x++) if (Img.A(im.P[y * im.W + x]) > 100) { if (l < 0) l = x; r = x; }
      if (l < 0) continue;
      int run = 0, rs = 0, best = 0, bs = 0;
      for (int x = l; x <= r; x++) { if (Img.A(im.P[y * im.W + x]) <= 100) { if (run == 0) rs = x; run++; if (run > best) { best = run; bs = rs; } } else run = 0; }
      if (best > im.W * 0.15) { if (top < 0) top = y; if (best > bestW) { bestW = best; bestC = bs + best / 2; } }
    }
    return new int[] { bestC, Math.Max(0, top), bestW };
  }
  // ── 가구 밑에 그려진 바닥판(마름모 받침) 지우기 ──
  // 아래 끝이 2:1 V자(한 줄 올라갈 때마다 폭이 약 4px씩 넓어지고 속이 꽉 참)면 바닥판으로 봄.
  // 바닥판 육각형(윗면 마름모 + 두께) 안에서, 테두리 쪽 바닥판 색과 비슷한 픽셀을 이어서 지움.
  static void Span(Img im, int y, out int l, out int r, out double fill) {
    l = -1; r = -1; int n = 0;
    for (int x = 0; x < im.W; x++) if (Img.A(im.P[y * im.W + x]) > 100) { if (l < 0) l = x; r = x; n++; }
    fill = r < 0 ? 0 : (double)n / (r - l + 1);
  }
  // 가장 큰 덩어리보다 frac 배 이상 작은, 떨어진 조각을 지움 (가장자리 찌꺼기·테두리선)
  public static void KeepMain(Img im, double frac) {
    int W = im.W, H = im.H; var lab = new int[W * H]; int bestN = 0, id = 0; var sizes = new List<int> { 0 }; var q = new Queue<int>();
    for (int s0 = 0; s0 < W * H; s0++) {
      if (Img.A(im.P[s0]) <= 16 || lab[s0] != 0) continue; id++; int n = 0; q.Enqueue(s0); lab[s0] = id;
      while (q.Count > 0) { int i = q.Dequeue(); n++; int x = i % W, y = i / W;
        for (int oy = -1; oy <= 1; oy++) for (int ox = -1; ox <= 1; ox++) { int xx = x + ox, yy = y + oy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; int j = yy * W + xx; if (lab[j] == 0 && Img.A(im.P[j]) > 16) { lab[j] = id; q.Enqueue(j); } } }
      sizes.Add(n); if (n > bestN) bestN = n;
    }
    for (int i = 0; i < W * H; i++) if (lab[i] != 0 && sizes[lab[i]] < bestN * frac) im.P[i] = 0;
  }
  static int Luma(int p) { return (Img.R(p) * 30 + Img.G(p) * 59 + Img.B(p) * 11) / 100; }
  // 4칸 걷기 그림 다시 배치: 칸 경계를 넘는 꼬리·가방이 옆 칸에 잘려 들어가고, 칸마다 사람 위치가 달라 걸을 때 좌우로 흔들림.
  // 큰 덩어리 4개(사람)를 찾고, 작은 조각은 가까운 사람에 붙인 뒤, 몸 무게중심을 칸 가운데·발끝을 같은 높이에 맞춰 새 4칸을 만듦.
  // 사람이 서로 붙어 덩어리가 4개가 안 되면 null (원래대로 4등분)
  public static Img Repack4(Img im, StringBuilder log) {
    int W = im.W, H = im.H; var lab = new int[W * H]; var sizes = new List<int> { 0 }; var sx = new List<double> { 0 }; var q = new Queue<int>(); int id = 0;
    for (int s0 = 0; s0 < W * H; s0++) {
      if (Img.A(im.P[s0]) <= 16 || lab[s0] != 0) continue; id++; int n = 0; double sumx = 0; q.Enqueue(s0); lab[s0] = id;
      while (q.Count > 0) { int i = q.Dequeue(); n++; int x = i % W, y = i / W; sumx += x;
        for (int oy = -1; oy <= 1; oy++) for (int ox = -1; ox <= 1; ox++) { int xx = x + ox, yy = y + oy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; int j = yy * W + xx; if (lab[j] == 0 && Img.A(im.P[j]) > 16) { lab[j] = id; q.Enqueue(j); } } }
      sizes.Add(n); sx.Add(sumx / n);
    }
    var big = Enumerable.Range(1, id).OrderByDescending(k => sizes[k]).Take(4).ToList();
    if (big.Count < 4 || sizes[big[3]] < sizes[big[0]] * 0.35) { log.Append("4칸 배치 못 함(덩어리 " + id + "개) "); return null; }
    big = big.OrderBy(k => sx[k]).ToList();
    var owner = new int[id + 1];
    for (int k = 1; k <= id; k++) { int best = 0; double bd = 1e9; for (int f = 0; f < 4; f++) { double d = Math.Abs(sx[k] - sx[big[f]]); if (d < bd) { bd = d; best = f; } } owner[k] = best; }
    int[] x0 = { W, W, W, W }, x1 = { -1, -1, -1, -1 }, y0 = { H, H, H, H }, y1 = { -1, -1, -1, -1 };
    for (int i = 0; i < W * H; i++) { if (lab[i] == 0) continue; int f = owner[lab[i]], x = i % W, y = i / W; if (x < x0[f]) x0[f] = x; if (x > x1[f]) x1[f] = x; if (y < y0[f]) y0[f] = y; if (y > y1[f]) y1[f] = y; }
    // 칸마다 그린 크기가 조금씩 달라 걸을 때 커졌다 작아졌다 함 → 머리 크기(위쪽 22% 띠의 폭)를 같게 맞춤
    double[] head = new double[4];
    for (int f = 0; f < 4; f++) {
      int band = y0[f] + (int)((y1[f] - y0[f]) * 0.22), hl = W, hr = -1;
      for (int y = y0[f]; y <= band; y++) for (int x = x0[f]; x <= x1[f]; x++) { int i = y * W + x; if (lab[i] != 0 && owner[lab[i]] == f) { if (x < hl) hl = x; if (x > hr) hr = x; } }
      head[f] = Math.Max(1, hr - hl + 1);
    }
    // 칸마다 머리·다리 비율도 조금씩 달라서 머리만 맞추면 키가 출렁임 → 머리 폭 비율과 키 비율의 가운데(기하평균)로 맞춤
    var sorted = head.OrderBy(v => v).ToArray(); double mid = (sorted[1] + sorted[2]) / 2;
    var hts = Enumerable.Range(0, 4).Select(f => (double)(y1[f] - y0[f] + 1)).ToArray(); var hs = hts.OrderBy(v => v).ToArray(); double midH = (hs[1] + hs[2]) / 2;
    double[] sc = new double[4]; for (int f = 0; f < 4; f++) sc[f] = Math.Max(0.88, Math.Min(1.12, Math.Sqrt((mid / head[f]) * (midH / hts[f]))));
    log.Append("머리 맞춤 " + string.Join("/", sc.Select(v => v.ToString("0.00"))) + " ");
    double[] cx = new double[4]; int half = 0, tall = 0;
    for (int f = 0; f < 4; f++) { cx[f] = sx[big[f]]; half = Math.Max(half, (int)Math.Ceiling(Math.Max(cx[f] - x0[f], x1[f] - cx[f]) * sc[f])); tall = Math.Max(tall, (int)Math.Ceiling((y1[f] - y0[f] + 1) * sc[f])); }
    int cw = half * 2 + 6, oh = tall + 4, bottom = oh - 2; var o = new Img { W = cw * 4, H = oh, P = new int[cw * 4 * oh] };
    for (int f = 0; f < 4; f++) for (int ny = 0; ny < oh; ny++) for (int c = 0; c < cw; c++) {
      int x = (int)Math.Round(cx[f] + (c - cw / 2) / sc[f]), y = (int)Math.Round(y1[f] - (bottom - ny) / sc[f]);
      if (x < 0 || y < 0 || x >= W || y >= H) continue; int i = y * W + x; if (lab[i] == 0 || owner[lab[i]] != f) continue;
      o.P[ny * o.W + f * cw + c] = im.P[i]; }
    return o;
  }
  // 색이 거의 없는(회색) 밝은 점을 지움: 갈색 그림 둘레에 남은 바둑판 무늬용
  public static void DropGray(Img im, int maxChroma, int minLuma) {
    for (int i = 0; i < im.P.Length; i++) { int p = im.P[i]; if (Img.A(p) <= 16) continue;
      int r = Img.R(p), g = Img.G(p), b = Img.B(p), mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
      if (mx - mn <= maxChroma && Luma(p) >= minLuma) im.P[i] = 0; }
  }
  public static string StripSlab(Img im) { return StripSlab(im, 0); }
  // ring > 0: 윗면 가운데 폭 (반폭 × ring) 띠는 지키기 — 가구 색이 바닥판과 같을 때(흰 화분 등)
  public static string StripSlab(Img im, double ring) {
    var bb = BBox(im); int by = bb.Bottom - 1, bh = bb.Height;
    int d1 = Math.Max(3, (int)(bh * 0.04)), d2 = Math.Max(d1 + 4, (int)(bh * 0.11));
    int l1, r1, l2, r2; double f1, f2;
    Span(im, by - d1, out l1, out r1, out f1); Span(im, by - d2, out l2, out r2, out f2);
    if (r1 < 0 || r2 < 0) return null;
    double slope = (double)((r2 - l2) - (r1 - l1)) / (d2 - d1);
    if (slope < 2.6 || slope > 5.6 || f1 < 0.85 || f2 < 0.85) return null;
    // 위로 올라가며 폭이 더 안 넓어지는 줄 = 좌우 꼭짓점 높이
    int ym = by - d2, lx = l2, rx = r2;
    for (int y = by - d2; y > bb.Top; y--) {
      int l, r; double f; Span(im, y, out l, out r, out f);
      if (r < 0) break;
      if (r - l > rx - lx + 1) { lx = l; rx = r; ym = y; } else if (ym - y > 6) break;
    }
    double cx = (lx + rx) / 2.0, hw = (rx - lx) / 2.0, hh = hw * 2.0 / slope;
    if (hw < bb.Width * 0.3) return null;
    // 두께: 왼쪽 꼭짓점 근처 세로로 불투명이 이어지는 길이
    int t = 0; int cxl = Math.Min(im.W - 1, lx + 2);
    for (int y = ym; y > bb.Top && Img.A(im.P[y * im.W + cxl]) > 100; y--) t++;
    t = Math.Max(2, Math.Min(t, (int)(hh * 0.6)));
    double topY = ym - t; int W = im.W, H = im.H;
    Func<int, int, double> inHex = (x, y) => { // 0 밖, 1 안, 테두리에서 얼마나 떨어졌는지(픽셀)
      double dx = Math.Abs(x - cx); if (dx > hw + 6) return -1;
      double k = Math.Max(0, 1 - dx / hw) * hh;
      double lo = ym + k + 6, hi = topY - k - 4;
      if (y > lo || y < hi) return -1;
      return Math.Min(Math.Min(lo - y, y - hi), (hw + 6 - dx) * 0.5);
    };
    // 바닥판 색 모으기: 옆면(꼭짓점 높이 아래)과 바깥 테두리 띠
    var seeds = new List<int>(); var pal = new List<double[]>();
    double band = Math.Max(4, hh * 0.18);
    for (int y = Math.Max(0, (int)(topY - hh - 3)); y <= Math.Min(H - 1, by); y++) for (int x = Math.Max(0, (int)(cx - hw - 2)); x <= Math.Min(W - 1, (int)(cx + hw + 2)); x++) {
      int p = im.P[y * W + x]; if (Img.A(p) < 100) continue;
      double e = inHex(x, y); if (e < 0) continue;
      bool side = y > ym + Math.Max(0, 1 - Math.Abs(x - cx) / hw) * hh - t + 1; // 윗면 앞 모서리보다 아래 = 옆면 (가구가 올 수 없음)
      if (side) {
        if (Luma(p) >= 70) { int s = Img.R(p) + Img.G(p) + Img.B(p) + 1; pal.Add(new double[] { (double)Img.R(p) / s, (double)Img.G(p) / s, s * 1.1 }); } // 옆면은 윗면보다 조금 어두움
        im.P[y * W + x] = 0; seeds.Add(y * W + x); continue;
      }
      bool corner = (Math.Abs(x - cx) > hw * 0.78 && e < band) // 좌우 꼭짓점 근처 윗면 = 거의 늘 바닥판
        || (ring > 0 && y > ym - t + 0.85 * hh);                // 지키는 띠가 있을 때는 앞 꼭짓점 근처 윗면도
      if (corner) { seeds.Add(y * W + x); if (Luma(p) >= 70) { int s = Img.R(p) + Img.G(p) + Img.B(p) + 1; pal.Add(new double[] { (double)Img.R(p) / s, (double)Img.G(p) / s, s }); } }
    }
    if (pal.Count < 20) return null;
    // 색 묶음(정규화 색 0.02 칸) 중 자주 나오는 것만
    var bins = new Dictionary<string, double[]>();
    var cnt = new Dictionary<string, int>();
    foreach (var c in pal) { string key = ((int)(c[0] * 50)) + "," + ((int)(c[1] * 50)); if (!cnt.ContainsKey(key)) { cnt[key] = 0; bins[key] = new double[] { 0, 0, 0 }; } cnt[key]++; bins[key][0] += c[0]; bins[key][1] += c[1]; bins[key][2] += c[2]; }
    var P = new List<double[]>();
    foreach (var kv in cnt) if (kv.Value >= pal.Count * 0.01) { var b = bins[kv.Key]; P.Add(new double[] { b[0] / kv.Value, b[1] / kv.Value, b[2] / kv.Value }); }
    Func<int, bool> like = p => {
      if (Img.A(p) < 100) return true; if (Luma(p) < 70) return false;
      int s = Img.R(p) + Img.G(p) + Img.B(p) + 1; double r = (double)Img.R(p) / s, g = (double)Img.G(p) / s;
      foreach (var c in P) { double dr = r - c[0], dg = g - c[1]; if (dr * dr + dg * dg < 0.03 * 0.03 && s > c[2] * 0.5 && s < c[2] * 1.2) return true; }
      return false;
    };
    var gone = new bool[W * H]; var q = new Queue<int>();
    foreach (var i in seeds) if (!gone[i] && like(im.P[i])) { gone[i] = true; q.Enqueue(i); }
    while (q.Count > 0) {
      int i = q.Dequeue(); int x = i % W, y = i / W;
      foreach (int j in new[] { x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1 }) {
        if (j < 0 || gone[j]) continue; if (inHex(j % W, j / W) < 0) continue;
        if (ring > 0 && Math.Abs(j % W - cx) < ring * hw && j / W < ym - t + 0.5 * hh && Img.A(im.P[j]) >= 100) continue; // 가운데 가구 자리는 지키기
        if (like(im.P[j])) { gone[j] = true; q.Enqueue(j); }
      }
    }
    if (ring > 0) // 지키는 띠 밖의 바닥판 색은 이어져 있지 않아도 지움 (줄눈에 막힌 타일 조각)
      for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
        int i = y * W + x; if (gone[i] || Img.A(im.P[i]) < 100 || inHex(x, y) < 0) continue;
        if (Math.Abs(x - cx) < ring * hw && y < ym - t + 0.5 * hh) continue;
        if (like(im.P[i])) gone[i] = true;
      }
    int removed = 0;
    for (int i = 0; i < W * H; i++) if (gone[i] && Img.A(im.P[i]) > 0) { im.P[i] = 0; removed++; }
    // 바닥판 테두리선·이음매처럼 남은 가는 찌꺼기: 이웃 8칸 중 5칸 이상 비면 지움 (바닥판 안에서만, 3번)
    for (int it = 0; it < 3; it++) {
      var kill = new List<int>();
      for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) {
        int i = y * W + x; if (Img.A(im.P[i]) == 0 || inHex(x, y) < 0) continue;
        int empty = 0; for (int oy = -1; oy <= 1; oy++) for (int ox = -1; ox <= 1; ox++) if ((ox != 0 || oy != 0) && Img.A(im.P[i + oy * W + ox]) == 0) empty++;
        if (empty >= 5) kill.Add(i);
      }
      foreach (var i in kill) im.P[i] = 0;
    }
    // 바닥판 테두리선처럼 떨어져 남은 조각 지우기
    KeepMain(im, 0.03);
    return "slope=" + slope.ToString("0.0") + " hw=" + (int)hw + " t=" + t + " removed=" + removed;
  }
  // 바닥판: 아래쪽 45% 줄에서 가장 왼쪽·오른쪽 점
  public static int[] Slab(Img im) {
    int l = im.W, r = -1;
    for (int y = (int)(im.H * 0.55); y < im.H; y++) for (int x = 0; x < im.W; x++) if (Img.A(im.P[y * im.W + x]) > 100) { if (x < l) l = x; if (x > r) r = x; }
    return r < 0 ? null : new int[] { r - l + 1, (l + r) / 2 };
  }
}
'@

$Src = (Resolve-Path $Src).Path
New-Item -ItemType Directory -Force $Dst | Out-Null
$Dst = (Resolve-Path $Dst).Path
$all = Get-ChildItem $Src -Recurse -Filter *.png | Where-Object { $_.FullName -notmatch '\\ref\\' -and $_.Name -notmatch '^_' }
# 다시 그린 그림(이름_v2, _v3 …)이 있으면 가장 큰 번호 하나만 쓰고, 이름은 _v 없이 저장
$pick = @{}
foreach ($f in $all) {
  $rel = $f.FullName.Substring($Src.Length + 1).Replace('\', '/')
  $base = $rel -replace '\.png$', ''
  $ver = 1
  if ($base -match '^(.*)_v(\d+)$') { $base = $Matches[1]; $ver = [int]$Matches[2] }
  if (-not $pick.ContainsKey($base) -or $pick[$base].Ver -lt $ver) { $pick[$base] = @{ Ver = $ver; File = $f } }
}

# 1단계: 읽고 배경 지우기
$items = @{}
$edgeLog = ''
$slabLog = ''
$packLog = New-Object Text.StringBuilder
foreach ($base in $pick.Keys) {
  $f = $pick[$base].File
  $key = $base
  $dir = $key.Split('/')[0]; $stem = $key.Split('/')[-1]
  $im = [Img]::Load($f.FullName)
  $painted = ($dir -ne 'scene' -or $stem -eq 'truck') -and -not ($dir -eq 'room' -and $stem -like 'floor*') -and [Builder]::HasPaintedBg($im)
  if ($dir -eq 'furniture') { $edgeLog += "$stem=$([Math]::Round([Builder]::EdgeOpaque($im), 2)) " }
  if ($painted) { [void][Builder]::ClearBg($im) }
  $stripped = $null
  # 1차 그림 중 바닥판을 같이 그려 온 가구 (눈으로 확인한 목록. 상자·쿠션처럼 원래 네모난 가구는 빼야 해서 자동으로 찾지 않음)
  # 2차(_v2 이상) 그림은 바닥판 없이 그려 오므로 지우지 않음
  if ($dir -eq 'furniture' -and $pick[$base].Ver -lt 2 -and $stem -match '^(table_round|chair|counter_wood|plant|grass_pot(_sprout|_grown)?|sofa_one|snack_cart(_half|_empty|_old)?)$') {
    [Builder]::KeepMain($im, 0.03); $stripped = [Builder]::StripSlab($im, $(if ($stem -eq 'plant') { 0.44 } else { 0 })); $slabLog += "`n  $stem : $(if ($stripped) { $stripped } else { '못 찾음' })"
  }
  # 2차 그림 중 배경 자리에 바둑판·회색 점이 남은 것 (눈으로 확인한 목록. 회색이 원래 색인 쥐·유리병 가구는 빼야 해서 자동으로 하지 않음)
  if ($dir -eq 'furniture' -and $stem -match '^(catbox|chair|giftbox|giftbox_2|dryer_bamboo)$' -and $pick[$base].Ver -ge 2) { [Builder]::DropGray($im, 14, 40); [Builder]::KeepMain($im, 0.03) }
  $grp = $null
  if ($dir -eq 'cat' -and $stem -match '^(cat_(sit|loaf|sleep|paw|walk|run)|kitten_sit)_(body|tabby|tuxedo|spots|patch|point|socks|face|face_closed)(_x4)?$') { $grp = 'cat/' + $Matches[1] + $Matches[4]; $layer = $Matches[3] }
  else { $layer = '' }
  if ($grp -and $layer -like 'face*' -and $dir -eq 'cat') { [Builder]::FaceClean($im) }
  if ($dir -eq 'people' -and $stem -like 'guest_hair_*') { [Builder]::HairFaceClear($im) }
  # 사람 걷기 4칸: 사람마다 같은 자리에 다시 배치 (칸 넘는 꼬리·가방 잘림, 좌우 흔들림 막기)
  if ($dir -eq 'people' -and $stem -match '_x4$') { [void]$packLog.Append("`n  $stem : "); $re = [Builder]::Repack4($im, $packLog); if ($re) { $im = $re; [void]$packLog.Append("다시 배치함") } }
  $items[$key] = [pscustomobject]@{ key = $key; dir = $dir; stem = $stem; im = $im; painted = $painted -and -not $stripped; grp = $grp; layer = $layer; x4 = $stem -match '_x4$' }
}

# 2단계: 자를 자리 (겹침 묶음은 함께)
$crop = @{}
foreach ($g in ($items.Values | Where-Object grp | Group-Object grp)) {
  $sizes = $g.Group | ForEach-Object { "$($_.im.W)x$($_.im.H)" } | Select-Object -Unique
  $body = $g.Group | Where-Object layer -eq 'body' | Select-Object -First 1
  if ($g.Name -like 'cat/*') {
    foreach ($it in $g.Group | Where-Object { $_.layer -in 'tabby','tuxedo','spots','patch','point','socks' }) {
      if ($body -and @($sizes).Count -eq 1) { [Builder]::PatternClean($it.im, $body.im, [Math]::Max(1, [int]($it.im.H / 90))) } else { [Builder]::PatternOpen($it.im, 1) }
    }
    if ($body) { [Builder]::Grayish($body.im) }
  }
  if (@($sizes).Count -gt 1) { foreach ($it in $g.Group) { $it.grp = $null }; continue } # 캔버스가 다르면 따로 자름
  $r = $null
  foreach ($it in $g.Group) { $b = [Builder]::BBox($it.im); if ($r) { $r = [Drawing.Rectangle]::Union($r, $b) } else { $r = $b } }
  foreach ($it in $g.Group) { $crop[$it.key] = $r }
}
foreach ($it in $items.Values) {
  if (-not $crop.ContainsKey($it.key)) { $crop[$it.key] = [Builder]::BBox($it.im) }
  if ($it.x4) { $r = $crop[$it.key]; $crop[$it.key] = New-Object Drawing.Rectangle 0, $r.Y, $it.im.W, $r.Height } # 칸 나눔 유지: 세로만 자름
  if ($it.dir -eq 'room' -and $it.stem -like 'floor*') { $crop[$it.key] = New-Object Drawing.Rectangle 0, 0, $it.im.W, $it.im.H }
}

# 3단계: 크기 정하기 (줄이기만)
function Target($it, $w, $h) {
  $s = $it.stem; $d = $it.dir
  if ($d -eq 'scene') { return [Math]::Min([double]1, 960 / [Math]::Max($w, $h)) }
  if ($d -eq 'icon') { return [Math]::Min([double]1, 96 / [Math]::Max($w, $h)) }
  if ($d -eq 'people' -and $s -match '_(base|joy|curious|sad)$') { return [Math]::Min([double]1, 256 / [Math]::Max($w, $h)) }
  if ($d -eq 'people') { return [Math]::Min([double]1, ($(if ($it.x4) { 160 } else { 180 })) / $h) }
  if ($d -eq 'cat') { return [Math]::Min([double]1, ($(if ($it.x4) { 96 } elseif ($s -like 'costume*') { 96 } else { 140 })) / $h) }
  if ($d -eq 'furniture') { return [Math]::Min([double]1, 320 / [Math]::Max($w, $h)) }
  if ($d -eq 'wall') { return [Math]::Min([double]1, 160 / [Math]::Max($w, $h)) }
  if ($d -eq 'room') { return [Math]::Min([double]1, 260 / [Math]::Max($w, $h)) }
  return 1
}
# 묶음은 같은 배율 (몸 기준)
$gscale = @{}
foreach ($it in $items.Values | Where-Object grp) { if (-not $gscale.ContainsKey($it.grp)) { $r = $crop[$it.key]; $gscale[$it.grp] = Target $it $r.Width $r.Height } }

$meta = [ordered]@{}
$total = 0
foreach ($it in ($items.Values | Sort-Object key)) {
  $r = $crop[$it.key]
  $im = [Builder]::Crop($it.im, $r)
  $s = if ($it.grp) { $gscale[$it.grp] } else { Target $it $im.W $im.H }
  $frames = if ($it.x4) { 4 } else { 1 }
  $w = [Math]::Max(1, [int][Math]::Round($im.W * $s)); if ($frames -gt 1) { $w = [Math]::Max(4, [int]([Math]::Round($im.W * $s / 4)) * 4) }
  $h = [Math]::Max(1, [int][Math]::Round($im.H * $s))
  if ($env:ART_DEBUG -and $it.key -match 'bed_basket$|counter_wood$|cat_loaf_body$') { "DEBUG $($it.key) src=$($it.im.W)x$($it.im.H) crop=$r im=$($im.W)x$($im.H) s=$s out=${w}x$h grp=$($it.grp)" }
  $bmp = [Builder]::Resize($im, $w, $h)
  $jpg = $it.dir -eq 'scene' -and $it.stem -ne 'truck'
  $ext = if ($jpg) { 'jpg' } else { 'png' }
  $out = Join-Path $Dst ($it.key.Replace('/', '\') + '.' + $ext)
  New-Item -ItemType Directory -Force (Split-Path $out) | Out-Null
  if ($jpg) {
    $enc = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
    $ps = New-Object Drawing.Imaging.EncoderParameters 1
    $ps.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), ([long]84)
    $flat = New-Object Drawing.Bitmap $w, $h
    $gg = [Drawing.Graphics]::FromImage($flat); $gg.Clear([Drawing.Color]::FromArgb(246, 234, 214)); $gg.DrawImage($bmp, 0, 0, $w, $h); $gg.Dispose()
    $flat.Save($out, $enc, $ps); $flat.Dispose()
  } else {
    # 다른 프로그램이 파일을 잡고 있으면 GDI+ 가 덮어쓰지 못함 → 메모리에 저장한 뒤 파일로 씀
    $ms = New-Object IO.MemoryStream; $bmp.Save($ms, [Drawing.Imaging.ImageFormat]::Png)
    try { [IO.File]::WriteAllBytes($out, $ms.ToArray()) } catch { "저장 못 함: $out ($($_.Exception.Message))" }
    $ms.Dispose()
  }
  $bmp.Dispose()
  $m = [ordered]@{ w = $w; h = $h }
  if ($frames -gt 1) { $m.f = $frames }
  if ($jpg) { $m.ext = 'jpg' }
  if ($it.painted -and $it.dir -eq 'furniture') { $sl = [Builder]::Slab($im); if ($sl) { $m.slab = @([int][Math]::Round($sl[0] * $s), [int][Math]::Round($sl[1] * $s)) } }
  if ($it.key -match '^people/guest_hair_') { $hl = [Builder]::Hole($im); $m.hole = @([int][Math]::Round($hl[0] * $s), [int][Math]::Round($hl[1] * $s), [int][Math]::Round($hl[2] * $s)) }
  if ($it.key -match '^people/guest_body_(stand|sit)$') { $hd = [Builder]::Head($im); $m.head = @([int][Math]::Round($hd[0] * $s), [int][Math]::Round($hd[1] * $s), [int][Math]::Round($hd[2] * $s)) }
  $meta[$it.key] = $m
  $total += (Get-Item $out).Length
}
$json = '{' + (($meta.GetEnumerator() | ForEach-Object { '"' + $_.Key + '":' + ($_.Value | ConvertTo-Json -Compress) }) -join ",`n") + '}'
[IO.File]::WriteAllText((Join-Path $Dst 'meta.json'), $json, (New-Object Text.UTF8Encoding $false))
$painted = @($items.Values | Where-Object painted | ForEach-Object key | Sort-Object)
"그림 $($meta.Count)장 → game/art ($([Math]::Round($total / 1MB, 1))MB)"
"그려 넣은 배경을 지운 그림 $($painted.Count)장: " + ($painted -join ', ')
"바닥판을 지운 가구:$slabLog"
"걷기 4칸 다시 배치:$($packLog.ToString())"
if ($env:ART_DEBUG) { "가장자리 불투명 비율: $edgeLog" }
