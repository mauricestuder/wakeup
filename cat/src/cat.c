/* Chubby Cat: a small pixel cat that chills on the Windows taskbar.
   The process sleeps in GetMessage and wakes only on a timer or the mouse;
   the picture is redrawn only when the frame really changes. */
#define WINVER 0x0A00
#define _WIN32_WINNT 0x0A00
#include <windows.h>
#include <windowsx.h>
#include <stdlib.h>
#include "frames.h"

#ifndef SPEED
#define SPEED 1            /* test builds run the cat's day faster */
#endif
#define KEY  L"Software\\ChubbyCat"
#define RUN  L"Software\\Microsoft\\Windows\\CurrentVersion\\Run"
#define NAME L"ChubbyCat"
enum { T_ANIM = 1, T_FULL = 2 };
enum { M_SLEEP = 1, M_AUTO, M_QUIT, M_SMALL, M_MEDIUM, M_LARGE, M_WALK, M_LOOK };
enum { AWAKE, LOAF, SLEEP };
#define SPINNER NLOOKS      /* the look after the cats */

static HWND wnd;
static HDC dc;
static HBITMAP bmp, oldBmp;
static unsigned *bits;
static int px, w, h;                       /* screen pixels per art pixel, window size */
static int size = 3, right = 16;           /* saved settings, right is in 96 dpi units */
static int wx, wy, flip;                   /* window position, 1 = facing right */
static int steps, phase, wander = 1, menuOpen;
static int look, spinPos, boost, paused;   /* look is saved too */
static int state = AWAKE, shown = -1, shownFlip, shownX, hidden, moods;
static struct { short frame, dx; int ms; } q[24];
static int qn, qi;
static int down, dragged, downX, grabX, lastX, strokeLen;
static DWORD strokeAt;

static int rnd(int a, int b) { return a + rand() % (b - a + 1); }

/* ---- settings ---- */
static int getInt(const wchar_t *n, int def) {
    DWORD v, s = sizeof v;
    return RegGetValueW(HKEY_CURRENT_USER, KEY, n, RRF_RT_REG_DWORD, 0, &v, &s) ? def : (int)v;
}
static void setInt(const wchar_t *n, int v) {
    RegSetKeyValueW(HKEY_CURRENT_USER, KEY, n, REG_DWORD, &v, sizeof v);
}
/* Startup is off unless the user ticks it in the menu; nothing else touches this key. */
static int startsWithWindows(void) {
    return !RegGetValueW(HKEY_CURRENT_USER, RUN, NAME, RRF_RT_REG_SZ, 0, 0, 0);
}
static void autostart(int on) {
    if (on) {
        wchar_t p[MAX_PATH + 3] = L"\"";
        DWORD n = GetModuleFileNameW(0, p + 1, MAX_PATH);
        if (!n || n >= MAX_PATH) return;
        lstrcatW(p, L"\"");
        RegSetKeyValueW(HKEY_CURRENT_USER, RUN, NAME, REG_SZ, p, (lstrlenW(p) + 1) * sizeof *p);
    } else RegDeleteKeyValueW(HKEY_CURRENT_USER, RUN, NAME);
}

/* ---- picture ---- */
static void draw(int f) {
    int m = flip && f < NLOOKS * NCAT;     /* the spinner is never mirrored */
    if (!bits || (f == shown && m == shownFlip && wx == shownX)) return;
    if (f != shown || m != shownFlip) {
        const char *s = FRAMES[f];
        for (int y = 0; y < FH; y++) {
            unsigned *row = bits + y * px * w;
            for (int x = 0; x < FW; x++) {
                unsigned c = PAL[s[y * FW + (m ? FW - 1 - x : x)] - '0'];
                for (int i = 0; i < px; i++) row[x * px + i] = c;
            }
            for (int i = 1; i < px; i++) memcpy(row + i * w, row, w * 4);
        }
        GdiFlush();
    }
    shown = f; shownFlip = m; shownX = wx;
    POINT o = {0, 0}, at = {wx, wy};
    SIZE sz = {w, h};
    BLENDFUNCTION b = {AC_SRC_OVER, 0, 255, AC_SRC_ALPHA};
    UpdateLayeredWindow(wnd, 0, &at, &sz, dc, &o, 0, &b, ULW_ALPHA);
}
/* Sit on top of the taskbar of the main screen; resize if the scaling changed. */
static void place(void) {
    int redraw = -1;
    int dpi = GetDpiForWindow(wnd), n = MulDiv(size, dpi ? dpi : 96, 96);
    if (n < 1) n = 1;
    if (n != px) {
        px = n; w = FW * px; h = FH * px;
        BITMAPINFO bi = {0};
        bi.bmiHeader.biSize = sizeof bi.bmiHeader;
        bi.bmiHeader.biWidth = w; bi.bmiHeader.biHeight = -h;   /* top-down */
        bi.bmiHeader.biPlanes = 1; bi.bmiHeader.biBitCount = 32;
        if (bmp) { SelectObject(dc, oldBmp); DeleteObject(bmp); }
        bmp = CreateDIBSection(dc, &bi, DIB_RGB_COLORS, (void **)&bits, 0, 0);
        oldBmp = SelectObject(dc, bmp);
        redraw = shown; shown = -1;
    }
    RECT r;
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &r, 0);
    wx = r.right - w - MulDiv(right, dpi ? dpi : 96, 96);
    if (wx > r.right - w) wx = r.right - w;
    if (wx < r.left) wx = r.left;
    wy = r.bottom - h;
    SetWindowPos(wnd, HWND_TOPMOST, wx, wy, 0, 0, SWP_NOSIZE | SWP_NOACTIVATE);
    if (redraw >= 0) draw(redraw);
}

/* ---- behaviour ---- */
static void hop(int f, int ms, int dx) {   /* dx: art pixels forward */
    if (qn < 24) { q[qn].frame = f; q[qn].dx = dx; q[qn++].ms = ms; }
}
static void add(int f, int ms) { hop(f, ms, 0); }
static void getUp(void) { state = AWAKE; moods = rnd(14, 26); }

/* Move forward, stopping at the ends of the taskbar. Returns 0 when there is no room left. */
static int forward(int dx) {
    RECT a;
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &a, 0);
    int x = wx + (flip ? dx : -dx) * px, ok = 1;
    if (x > a.right - w) { x = a.right - w; ok = 0; }
    if (x < a.left) { x = a.left; ok = 0; }
    wx = x;
    right = MulDiv(a.right - w - x, 96, GetDpiForWindow(wnd));
    return ok;
}
static void stroll(void) {                 /* pick a spot somewhere on the taskbar and go there */
    RECT a;
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &a, 0);
    int room = a.right - a.left - w, d = 0;
    for (int i = 0; i < 8 && abs(d) < w / 2; i++) d = (room > 0 ? a.left + rnd(0, room) : wx) - wx;
    if (abs(d) < w / 4) return;
    flip = d > 0;
    steps = abs(d) / (2 * px);
    if (steps > 110) steps = rnd(50, 110);  /* long trips get a break */
    phase = 0;
}
static void sitFor(int ms) { add(F_SIT, ms); }

static void think(void) {                  /* the queue is empty: what now? */
    qn = qi = 0;
    if (down || menuOpen) { add(state == SLEEP ? F_CURL0 : state == LOAF ? F_LOAF : F_SIT, 400); return; }
    if (state == SLEEP) {
        if (--moods <= 0) {                /* wake up slowly */
            add(F_CURL4, 900); add(F_LOAF_SHUT, 900); add(F_LOAF_HALF, 1200); add(F_LOAF, 1500);
            add(F_STRETCH1, 500); add(F_STRETCH2, 1500); add(F_STRETCH1, 400); add(F_STAND, 700);
            getUp();
        } else {
            add(F_CURL0, 1300); add(flip ? F_CURL1M : F_CURL1, 1300); add(flip ? F_CURL2M : F_CURL2, 1300);
            add(flip ? F_CURL3M : F_CURL3, 1300); add(F_CURL0, 1300); add(F_CURL4, 1300);
        }
    } else if (state == LOAF) {
        if (--moods <= 0) {
            add(F_LOAF_HALF, 1500); add(F_LOAF_SHUT, 2500);
            state = SLEEP; moods = rnd(15, 40);            /* 2 to 5 minutes */
        } else if (rnd(0, 2)) {
            add(F_LOAF, rnd(2500, 6000)); add(F_LOAF_SHUT, 140);
        } else {
            add(F_LOAF_HALF, 900);
            for (int i = 0; i < 3; i++) { add(F_LOAF_SHUT, 1400); add(F_LOAF_SHUT2, 1400); }
            add(F_LOAF_HALF, 600);
        }
    } else {
        if (--moods <= 0) {                /* getting sleepy */
            sitFor(1200); add(F_YAWN, 1200); add(F_SIT_HALF, 1200); add(F_SIT_BLINK, 500);
            state = LOAF; moods = rnd(4, 9);
            return;
        }
        if (wander && rnd(0, 1)) {          /* a walk */
            stroll();
            if (!steps) sitFor(1500);
        } else switch (rnd(0, 11)) {
        case 0: case 5:                    /* washing a paw */
            sitFor(600);
            for (int i = 0; i < 6; i++) { add(F_LICK1, 260); add(F_LICK2, 260); }
            sitFor(1200); break;
        case 6:                            /* a big stretch */
            add(F_STAND, 500); add(F_STRETCH1, 500); add(F_STRETCH2, 1400); add(F_STRETCH1, 400); add(F_STAND, 800); break;
        case 7:                            /* hunting something invisible */
            if (wander) {
                add(F_CROUCH1, 1200);
                for (int i = 0; i < 5; i++) { add(F_CROUCH2, 130); add(F_CROUCH1, 130); }
                hop(F_LEAP, 90, 7); hop(F_LEAP, 90, 7); hop(F_LEAP, 90, 7);
                hop(F_CROUCH1, 500, 3); add(F_STAND, 900); add(F_STAND_BLINK, 140); add(F_STAND, 600);
                break;
            }                              /* fall through */
        case 1: case 8:                    /* tail swishing */
            sitFor(900);
            for (int i = 0; i < 3; i++) { add(F_SIT_T1, 300); add(F_SIT, 200); add(F_SIT_T2, 300); add(F_SIT, 200); }
            break;
        case 2: case 9:                    /* ear twitch and a slow blink */
            sitFor(rnd(1500, 3000)); add(F_SIT_EAR, 120); add(F_SIT, 120); add(F_SIT_EAR, 120);
            sitFor(1500); add(F_SIT_HALF, 600); add(F_SIT_BLINK, 900); add(F_SIT_HALF, 400); break;
        case 3:                            /* turn round */
            add(F_STAND, 500); flip = !flip; break;
        case 10:                           /* just standing there */
            add(F_STAND, 1200); add(F_STAND_TAIL, 300); add(F_STAND, 300); add(F_STAND_TAIL, 300); add(F_STAND, 900); break;
        default:
            for (int i = 0; i < 3; i++) { sitFor(rnd(1500, 4500)); add(F_SIT_BLINK, 140); }
        }
    }
}
/* Turns gently by itself; a flick makes it race and slow down again. */
static void spin(void) {
    int inc = boost > 45 ? 3 : boost > 18 ? 2 : 1;
    draw(NLOOKS * NCAT + spinPos);
    if (paused) { KillTimer(wnd, T_ANIM); return; }
    spinPos = (spinPos + inc) % NSPIN;
    if (boost) boost--;
    SetCoalescableTimer(wnd, T_ANIM, boost ? 32 : 62, 0, TIMERV_DEFAULT_COALESCING);
}
static void step(void) {
    if (hidden) return;
    if (look == SPINNER) { spin(); return; }
    if (steps > 0) {                       /* walking: 2 art pixels per frame, the pace of his paws */
        if (!forward(2)) steps = 1;
        draw(look * NCAT + F_WALK0 + phase);
        phase = (phase + 1) % 8;
        if (!--steps) { qn = qi = 0; add(F_STAND, 500); add(F_STAND_BLINK, 140); add(F_STAND, 400); }
        SetCoalescableTimer(wnd, T_ANIM, 95 / (SPEED > 4 ? 4 : SPEED), 0, TIMERV_DEFAULT_COALESCING);
        return;
    }
    if (qi >= qn) {
        think();
        if (steps > 0) { step(); return; }
    }
    int ms = q[qi].ms / SPEED;
    if (q[qi].dx) forward(q[qi].dx);
    draw(look * NCAT + q[qi++].frame);
    /* long pauses may slip a little, so Windows can bundle them with other work */
    SetCoalescableTimer(wnd, T_ANIM, ms, 0, ms > 1000 ? ms / 8 : TIMERV_DEFAULT_COALESCING);
}
static void pet(void) {
    if (look == SPINNER) { paused = 0; boost = 90; step(); return; }
    int lying = state != AWAKE;
    qn = qi = steps = 0;
    if (state == SLEEP) { add(F_CURL4, 250); add(F_LOAF_HALF, 500); }
    for (int i = 0; i < 3; i++) {
        add(lying ? F_LOAF_HAPPY : F_HAPPY1, 350);
        add(lying ? F_LOAF_HAPPY2 : F_HAPPY2, 350);
    }
    if (lying) add(F_LOAF, 900);
    getUp();
    step();
}
/* A game or video filling the main screen? Then get out of the way. */
static int fullscreen(void) {
    HWND f = GetForegroundWindow();
    if (!f || f == wnd || f == GetDesktopWindow() || f == GetShellWindow() || !IsWindowVisible(f)) return 0;
    wchar_t c[32] = L"";
    GetClassNameW(f, c, 32);
    if (!lstrcmpW(c, L"WorkerW") || !lstrcmpW(c, L"Progman")) return 0;
    /* a normal maximized window can also fill the screen if the taskbar auto-hides */
    if (IsZoomed(f) && (GetWindowLongW(f, GWL_STYLE) & WS_CAPTION) == WS_CAPTION) return 0;
    DWORD ex = GetWindowLongW(f, GWL_EXSTYLE);
    if (ex & WS_EX_NOACTIVATE) return 0;
    /* Start, Search and Task View are screen-sized too, but belong to Windows */
    if (!lstrcmpW(c, L"Windows.UI.Core.CoreWindow") || !lstrcmpW(c, L"XamlExplorerHostIslandWindow")) return 0;
    RECT r;
    GetWindowRect(f, &r);
    return r.left <= 0 && r.top <= 0 && r.right >= GetSystemMetrics(SM_CXSCREEN) && r.bottom >= GetSystemMetrics(SM_CYSCREEN);
}
static void checkFull(void) {
    int f = fullscreen();
    if (f == hidden) return;
    hidden = f;
    if (f) { KillTimer(wnd, T_ANIM); ShowWindow(wnd, SW_HIDE); }
    else { ShowWindow(wnd, SW_SHOWNOACTIVATE); place(); step(); }
}
static void menu(void) {
    menuOpen = 1; steps = 0; qi = qn;       /* he waits while you choose */
    if (look != SPINNER) step();
    HMENU m = CreatePopupMenu(), s = CreatePopupMenu(), l = CreatePopupMenu();
    POINT p;
    AppendMenuW(s, size == 2 ? MF_CHECKED : 0, M_SMALL, L"Small");
    AppendMenuW(s, size == 3 ? MF_CHECKED : 0, M_MEDIUM, L"Medium");
    AppendMenuW(s, size == 4 ? MF_CHECKED : 0, M_LARGE, L"Large");
    static const wchar_t *const names[] = {L"Chubby cat", L"Slim cat", L"Fidget spinner"};
    for (int i = 0; i <= SPINNER; i++) AppendMenuW(l, look == i ? MF_CHECKED : 0, M_LOOK + i, names[i]);
    AppendMenuW(m, 0, M_SLEEP, look == SPINNER ? (paused ? L"Spin" : L"Stop spinning")
                                               : state == SLEEP ? L"Wake up" : L"Go to sleep");
    AppendMenuW(m, MF_POPUP, (UINT_PTR)l, L"Look");
    AppendMenuW(m, MF_POPUP, (UINT_PTR)s, L"Size");
    if (look != SPINNER) AppendMenuW(m, wander ? MF_CHECKED : 0, M_WALK, L"Walk around");
    AppendMenuW(m, startsWithWindows() ? MF_CHECKED : 0, M_AUTO, L"Start with Windows");
    AppendMenuW(m, MF_SEPARATOR, 0, 0);
    AppendMenuW(m, 0, M_QUIT, L"Goodbye (close)");
    GetCursorPos(&p);
    int c = 0;
    for (int i = 0; i < 2 && !c; i++) {    /* getting focus can close the first menu at once: reopen it */
        MSG g;
        SetForegroundWindow(wnd);
        while (PeekMessageW(&g, wnd, WM_CANCELMODE, WM_CANCELMODE, PM_REMOVE)) {}
        DWORD t = GetTickCount();
        c = TrackPopupMenu(m, TPM_RETURNCMD | TPM_NONOTIFY | TPM_BOTTOMALIGN | TPM_RIGHTALIGN, p.x, p.y, 0, wnd, 0);
        if (GetTickCount() - t > 150) break;
    }
    DestroyMenu(m);
    menuOpen = 0;
    if (c >= M_LOOK) {
        look = c - M_LOOK; setInt(L"Look", look);
        paused = boost = qn = qi = 0;
        steps = 0;
        if (state != AWAKE) getUp();
        step();
    } else if (c == M_SLEEP && look == SPINNER) { paused = !paused; boost = 0; step(); }
    else if (c == M_SLEEP) {
        qn = qi = 0;
        if (state == SLEEP) moods = 0;
        else {
            if (state == AWAKE) { add(F_SIT, 300); add(F_YAWN, 1100); add(F_SIT_HALF, 500); }
            add(F_LOAF_HALF, 900); add(F_LOAF_SHUT, 1200);
            state = SLEEP; moods = rnd(15, 40);
        }
        step();
    } else if (c == M_WALK) { wander = !wander; setInt(L"Walk", wander); }
    else if (c == M_AUTO) autostart(!startsWithWindows());
    else if (c == M_QUIT) DestroyWindow(wnd);
    else if (c >= M_SMALL) { size = c - M_SMALL + 2; setInt(L"Size", size); place(); }
}

static LRESULT CALLBACK proc(HWND hw, UINT msg, WPARAM wp, LPARAM lp) {
    static UINT taskbarCreated;
    switch (msg) {
    case WM_CREATE: taskbarCreated = RegisterWindowMessageW(L"TaskbarCreated"); return 0;
    case WM_TIMER:
        if (wp == T_ANIM) step(); else checkFull();
        return 0;
    case WM_MOUSEACTIVATE: return MA_NOACTIVATE;
    case WM_LBUTTONDOWN: {
        POINT p; RECT r;
        GetCursorPos(&p); GetWindowRect(hw, &r);
        down = 1; dragged = 0; downX = p.x; grabX = p.x - r.left;
        if (look != SPINNER && state == AWAKE) { steps = 0; qi = qn; step(); }
        SetCapture(hw);
        return 0;
    }
    case WM_MOUSEMOVE: {
        POINT p;
        GetCursorPos(&p);
        if (down) {
            if (abs(p.x - downX) > 4) dragged = 1;
            if (dragged) {
                RECT a;
                SystemParametersInfoW(SPI_GETWORKAREA, 0, &a, 0);
                int x = p.x - grabX;
                if (x > a.right - w) x = a.right - w;
                if (x < a.left) x = a.left;
                right = MulDiv(a.right - w - x, 96, GetDpiForWindow(hw));
                if (abs(x - wx) > 2) flip = x > wx;
                wx = x;
                draw(shown);               /* moves the window */
            }
        } else {                           /* stroking her with the mouse */
            DWORD t = GetTickCount();
            if (t - strokeAt > 500) strokeLen = 0; else strokeLen += abs(p.x - lastX);
            strokeAt = t; lastX = p.x;
            if (strokeLen > w * 5 / 2) { strokeLen = 0; pet(); }
        }
        return 0;
    }
    case WM_LBUTTONUP:
        if (!down) return 0;
        down = 0;
        ReleaseCapture();
        if (dragged) setInt(L"Right", right); else pet();
        return 0;
    case WM_CAPTURECHANGED: down = 0; return 0;
    case WM_RBUTTONUP: menu(); return 0;
    case WM_SETCURSOR: SetCursor(LoadCursor(0, IDC_HAND)); return TRUE;
    case WM_DISPLAYCHANGE: case WM_DPICHANGED: case WM_SETTINGCHANGE:
        if (dc && !down) place();
        return 0;
    case WM_ENDSESSION: if (wp) DestroyWindow(hw); return 0;
    case WM_DESTROY: PostQuitMessage(0); return 0;
    }
    if (taskbarCreated && msg == taskbarCreated && dc) place();
    return DefWindowProcW(hw, msg, wp, lp);
}

int WINAPI wWinMain(HINSTANCE inst, HINSTANCE prev, PWSTR cmd, int show) {
    (void)prev; (void)cmd; (void)show;
    HANDLE one = CreateMutexW(0, FALSE, L"ChubbyCatRunning");
    if (GetLastError() == ERROR_ALREADY_EXISTS) return 0;      /* one cat is enough */
    srand(GetTickCount());
    wander = getInt(L"Walk", 1) != 0;
    size = getInt(L"Size", 3);
    if (size < 2 || size > 4) size = 3;
    look = getInt(L"Look", 0);
    if (look < 0) look = 0;
    if (look > SPINNER) look = SPINNER;    /* 1.2 and 1.3 had one more look before the spinner */
    right = getInt(L"Right", 16);

    WNDCLASSW wc = {0};
    wc.lpfnWndProc = proc; wc.hInstance = inst; wc.lpszClassName = NAME;
    wc.hIcon = LoadIconW(inst, MAKEINTRESOURCEW(1));
    RegisterClassW(&wc);
    wnd = CreateWindowExW(WS_EX_LAYERED | WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE,
                          NAME, L"Chubby Cat", WS_POPUP, 0, 0, 1, 1, 0, 0, inst, 0);
    if (!wnd) return 1;
    dc = CreateCompatibleDC(0);
    getUp();
    place();
    ShowWindow(wnd, SW_SHOWNOACTIVATE);
    step();
    SetCoalescableTimer(wnd, T_FULL, 1500, 0, 400);

    MSG m;
    while (GetMessageW(&m, 0, 0, 0) > 0) DispatchMessageW(&m);
    if (one) CloseHandle(one);             /* so she can come right back */
    return 0;
}
