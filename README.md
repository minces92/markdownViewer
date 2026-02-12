# Markdown Viewer Lite

**Markdown Viewer Lite**는 Electron 기반의 가볍고 강력한 마크다운 뷰어 및 에디터입니다.
사용자 편의성을 고려한 탭 인터페이스, 다크 모드, 코드 하이라이팅 등 다양한 기능을 제공하며, 성능 최적화를 위해 모듈 지연 로딩 기술이 적용되었습니다.

## ✨ 주요 기능 (Features)

### 1. 탭 인터페이스 (Tabbed Interface)
- **멀티 탭 지원**: 여러 개의 마크다운 파일을 동시에 열어두고 작업할 수 있습니다.
- **탭 관리**:
    - **새 탭**: `Ctrl+N` 또는 `+` 버튼으로 새 탭 생성.
    - **탭 닫기**: `Ctrl+W` 또는 `x` 버튼으로 탭 닫기.
    - **탭 이동**: 드래그 앤 드롭(Drag & Drop)으로 탭 순서를 자유롭게 변경할 수 있습니다.
- **세션 복원**: 앱을 껐다 켜도 이전에 열려있던 파일들과 탭 위치가 그대로 복원됩니다.

### 2. 테마 및 디자인 (Theming & UI)
- **다크 모드/라이트 모드**: 우측 상단의 테마 버튼을 통해 즉시 모드 전환이 가능합니다.
- **완벽한 테마 동기화**:
    - **에디터 & 프리뷰**: 테마에 맞춰 배경색과 글자색이 자동 조정됩니다.
    - **코드 블럭**: 라이트 모드는 Visual Studio 스타일, 다크 모드는 VS2015 Dark 스타일이 적용됩니다.
    - **네이티브 UI**: 윈도우 타이틀 바 및 컨텍스트 메뉴도 시스템 테마 설정에 맞춰 변경됩니다.
    - **스크롤바**: 테마에 맞는 커스텀 스크롤바 디자인이 적용됩니다.

### 3. 강력한 마크다운 뷰어 (Powerful Viewer)
- **구문 강조 (Syntax Highlighting)**: `highlight.js`를 커스텀 렌더러와 통합하여 모든 언어의 코드를 자동으로 감지하고 하이라이팅합니다.
- **코드 복사**: 코드 블럭에 마우스를 올리면 'Copy' 버튼이 나타나 원클릭으로 코드를 복사할 수 있습니다.
- **Zoom In/Out**: `Ctrl + 마우스 휠`로 화면 배율을 조절할 수 있습니다 (0.5x ~ 3.0x).

### 4. 파일 관리 (File Operations)
- **애플리케이션 메뉴**: `File`, `Edit`, `View` 메뉴를 통해 기본적인 파일 제어 및 편집 기능을 제공합니다.
- **Drag & Drop**: 파일을 앱으로 드래그하여 즉시 열 수 있습니다.
- **저장/다른 이름으로 저장**: `Ctrl+S`, `Ctrl+Shift+S` 단축키를 지원합니다.

---

## 🛠 사용된 기술 (Tech Stack)

### Core
- **[Electron](https://www.electronjs.org/)**: 크로스 플랫폼 데스크탑 애플리케이션 프레임워크.
    - **IPC (Inter-Process Communication)**: Main 프로세스와 Renderer 프로세스 간의 비동기 통신을 통해 파일 시스템 접근 및 네이티브 UI 제어.
    - **Native Theme**: `nativeTheme` API를 사용하여 윈도우 시스템 테마와 연동.

### Rendering & Logic
- **[Marked](https://marked.js.org/)**: 빠르고 확장 가능한 마크다운 파서.
    - Custom Renderer를 구현하여 코드 블럭 렌더링 시 `highlight.js`를 강제로 적용하도록 최적화.
- **[Highlight.js](https://highlightjs.org/)**: 구문 강조 라이브러리.
    - 언어 자동 감지 및 테마별 CSS 동적 로딩 적용.
- **HTML5 Drag & Drop API**: 탭 순서 변경 기능 구현.

### Performance
- **Lazy Loading**: `marked`와 `highlight.js` 등 무거운 라이브러리는 `requestIdleCallback` 또는 필요 시점에 로딩하여 초기 실행 속도(Startup Time)를 최적화했습니다.
- **Local Storage**: 사용자의 마지막 세션(열린 파일 목록, 활성 탭, 테마 설정)을 로컬에 저장하여 UX 연속성을 보장합니다.

---

## 📂 프로젝트 구조 (Structure)

```
markdown-viewer-lite/
├── main.js             # [Main Process] 앱 생명주기, 윈도우 생성, 파일 IO, IPC 처리
├── renderer.js         # [Renderer Process] UI 로직, 탭 관리, 마크다운 렌더링, 이벤트 처리
├── index.html          # 앱의 기본 레이아웃 및 탭 컨테이너 구조
├── styles.css          # 전체 스타일 정의 (CSS Variables를 활용한 테마 시스템)
├── highlight-light.css # 코드 하이라이팅 (Light Theme - VS Style)
├── highlight-dark.css  # 코드 하이라이팅 (Dark Theme - VS2015 Style)
└── package.json        # 프로젝트 설정 및 의존성 관리
```

## 🚀 설치 및 실행 (How to Run)

```bash
# 의존성 설치
npm install

# 개발 모드 실행
npm start

# 빌드 (Windows Installer 생성)
npm run dist

# ⚡ 원클릭 빌드 (One-Click Build)
`node_modules`가 없어도 자동으로 설치하고 빌드하려면 포함된 배치 파일을 실행하세요:
**`build_installer.bat` 더블 클릭**
```
