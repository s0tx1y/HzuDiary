; 설치 창 디자인. 기본 창(SpiderBanner)이 뜬 직후 숨기고, 원래 진행 막대를 그림 위로 옮겨 쓴다.
!ifndef BUILD_UNINSTALLER
!include LogicLib.nsh
!ifndef PRETTY_DIR
  !define PRETTY_DIR "${BUILD_RESOURCES_DIR}"
!endif
ManifestDPIAware true
!define MUI_PAGE_CUSTOMFUNCTION_SHOW prettyVeil
Var pzPage
Var pzDpi
Var pzBar
Var pzPic
Var pzImg

!macro PX out val
  IntOp ${out} ${val} * $pzDpi
  IntOp ${out} ${out} / 96
!macroend

; 다 꾸미기 전까지는 투명하게 두어 기본 창이 번쩍 보이지 않게 한다
Function prettyVeil
  System::Call 'user32::GetWindowLongW(p $HWNDPARENT, i -20) i .r0'
  IntOp $0 $0 | 0x80000
  System::Call 'user32::SetWindowLongW(p $HWNDPARENT, i -20, i r0)'
  System::Call 'user32::SetLayeredWindowAttributes(p $HWNDPARENT, i 0, i 0, i 2)'
  ; 그림 칸은 창을 그리는 스레드인 여기서 만들어야 화면에 나온다 (설치 작업은 다른 스레드에서 돈다)
  InitPluginsDir
  StrCpy $pzDpi 96
  System::Call 'user32::GetDpiForSystem() i .s'
  Pop $0
  ${If} $0 != "error"
  ${AndIf} $0 >= 96
    StrCpy $pzDpi $0
  ${EndIf}
  ${If} $pzDpi <= 96
    File "/oname=$PLUGINSDIR\setup.bmp" "${PRETTY_DIR}\setup-100.bmp"
  ${ElseIf} $pzDpi <= 120
    File "/oname=$PLUGINSDIR\setup.bmp" "${PRETTY_DIR}\setup-125.bmp"
  ${ElseIf} $pzDpi <= 144
    File "/oname=$PLUGINSDIR\setup.bmp" "${PRETTY_DIR}\setup-150.bmp"
  ${Else}
    File "/oname=$PLUGINSDIR\setup.bmp" "${PRETTY_DIR}\setup-200.bmp"
  ${EndIf}
  !insertmacro PX $1 440
  !insertmacro PX $2 460
  FindWindow $0 "#32770" "" $HWNDPARENT
  System::Call 'user32::LoadImageW(p 0, w "$PLUGINSDIR\setup.bmp", i 0, i r1, i r2, i 0x10) p .s'
  Pop $pzImg
  System::Call 'user32::CreateWindowExW(i 0, w "STATIC", w "", i 0x4400000E, i 0, i 0, i r1, i r2, p r0, p 0, p 0, p 0) p .s'
  Pop $pzPic
  SendMessage $pzPic 0x172 0 $pzImg
FunctionEnd

!macro prettyShow
  Push $0
  Push $1
  Push $2
  Push $3
  Push $4
  Push $5
  !insertmacro PX $1 440
  !insertmacro PX $2 460

  ; 진행 막대가 있는 안쪽 화면을 찾고, 다른 것은 모두 숨긴다
  StrCpy $0 0
  StrCpy $pzPage 0
  ${Do}
    FindWindow $0 "" "" $HWNDPARENT $0
    ${If} $0 = 0
      ${ExitDo}
    ${EndIf}
    GetDlgItem $3 $0 1004
    GetDlgItem $4 $0 1016
    ${If} $3 <> 0
    ${AndIf} $4 <> 0
      StrCpy $pzPage $0
    ${Else}
      ShowWindow $0 0
    ${EndIf}
  ${Loop}
  ${If} $pzPage <> 0
    StrCpy $0 0
    ${Do}
      FindWindow $0 "" "" $pzPage $0
      ${If} $0 = 0
        ${ExitDo}
      ${EndIf}
      ShowWindow $0 0
    ${Loop}
    ; 테두리와 제목 줄을 없애고 화면 가운데로
    System::Call 'user32::SetWindowLongW(p $HWNDPARENT, i -16, i 0x92000000)'
    System::Call 'user32::GetSystemMetrics(i 0) i .r3'
    System::Call 'user32::GetSystemMetrics(i 1) i .r4'
    IntOp $3 $3 - $1
    IntOp $3 $3 / 2
    IntOp $4 $4 - $2
    IntOp $4 $4 / 2
    System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i r3, i r4, i r1, i r2, i 0x24)'
    System::Call 'user32::SetWindowPos(p $pzPage, p 0, i 0, i 0, i r1, i r2, i 0x40)'
    ; Windows 11은 둥근 모서리와 그림자를 직접 그려 준다. 없는 버전에서는 조용히 넘어간다
    System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 33, *i 2, i 4)'
    ShowWindow $pzPic 5
    ; 진행 막대: 분홍색 알약 모양
    GetDlgItem $pzBar $pzPage 1004
    System::Call 'uxtheme::SetWindowTheme(p $pzBar, w " ", w " ")'
    System::Call 'user32::SetWindowLongW(p $pzBar, i -20, i 0)'
    System::Call 'user32::SetWindowLongW(p $pzBar, i -16, i 0x54000001)'
    SendMessage $pzBar 0x409 0 0x00A78FF7
    SendMessage $pzBar 0x2001 0 0x00FFFFFF
    !insertmacro PX $3 90
    !insertmacro PX $4 362
    !insertmacro PX $0 260
    !insertmacro PX $5 10
    System::Call 'user32::SetWindowPos(p $pzBar, p 0, i r3, i r4, i r0, i r5, i 0x60)'
    IntOp $0 $0 + 1
    IntOp $3 $5 + 1
    System::Call 'gdi32::CreateRoundRectRgn(i 0, i 0, i r0, i r3, i r5, i r5) p .r4'
    System::Call 'user32::SetWindowRgn(p $pzBar, p r4, i 1)'
    System::Call 'user32::RedrawWindow(p $HWNDPARENT, p 0, p 0, i 0x185)'
  ${EndIf}
  System::Call 'user32::SetLayeredWindowAttributes(p $HWNDPARENT, i 0, i 255, i 2)'
  Pop $5
  Pop $4
  Pop $3
  Pop $2
  Pop $1
  Pop $0
!macroend

; 기본 매크로를 바꿔 쓰면 이 둘은 직접 불러와야 한다
!include "getProcessInfo.nsh"
Var pid

!macro customCheckAppRunning
  ${IfNot} ${Silent}
    !insertmacro prettyShow
  ${EndIf}
  ; 이름이 바뀌기 전 버전이 펫으로 떠 있으면 파일을 바꿀 수 없으므로 먼저 닫는다
  nsExec::Exec 'taskkill /F /IM "몽글 다이어리.exe"'
  Pop $0
  !insertmacro IS_POWERSHELL_AVAILABLE
  !insertmacro _CHECK_APP_RUNNING
!macroend
!endif
