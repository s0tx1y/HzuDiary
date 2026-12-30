; 설치 창 디자인. 기본 창(SpiderBanner)이 뜬 직후 숨기고, 원래 진행 막대를 그림 위로 옮겨 쓴다.
!ifndef BUILD_UNINSTALLER
!include LogicLib.nsh
!include FileFunc.nsh
!ifndef PRETTY_DIR
  !define PRETTY_DIR "${BUILD_RESOURCES_DIR}"
!endif
ManifestDPIAware true
; 첫 화면: 설치 위치 고르기. 이어서 기본 설치 화면이 온다
Page custom prettyWhere prettyWhereLeave
!define MUI_PAGE_CUSTOMFUNCTION_SHOW prettyVeil
Var pzPage
Var pzDpi
Var pzBar
Var pzPic
Var pzImg
Var pzWhere
Var pzDir
Var pzPath
Var pzFont

!macro prettyDpi
  StrCpy $pzDpi 96
  System::Call 'user32::GetDpiForSystem() i .s'
  Pop $0
  ${If} $0 != "error"
  ${AndIf} $0 >= 96
    StrCpy $pzDpi $0
  ${EndIf}
!macroend

; 화면 배율에 맞는 그림을 꺼낸다
!macro prettyPic name
  ${If} $pzDpi <= 96
    File "/oname=$PLUGINSDIR\${name}.bmp" "${PRETTY_DIR}\${name}-100.bmp"
  ${ElseIf} $pzDpi <= 120
    File "/oname=$PLUGINSDIR\${name}.bmp" "${PRETTY_DIR}\${name}-125.bmp"
  ${ElseIf} $pzDpi <= 144
    File "/oname=$PLUGINSDIR\${name}.bmp" "${PRETTY_DIR}\${name}-150.bmp"
  ${Else}
    File "/oname=$PLUGINSDIR\${name}.bmp" "${PRETTY_DIR}\${name}-200.bmp"
  ${EndIf}
!macroend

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
  !insertmacro prettyDpi
  !insertmacro prettyPic setup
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

; ───────── 설치 위치 고르기 ─────────
; 단추는 그림을 얹은 진짜 단추라서 Tab과 Space로도 쓸 수 있다
!macro prettyButton name label x y w h fn
  !insertmacro prettyPic ${name}
  !insertmacro PX $1 ${x}
  !insertmacro PX $2 ${y}
  !insertmacro PX $3 ${w}
  !insertmacro PX $4 ${h}
  nsDialogs::CreateControl BUTTON 0x54010080 0 $1 $2 $3 $4 "${label}"
  Pop $5
  System::Call 'uxtheme::SetWindowTheme(p r5, w " ", w " ")'
  System::Call 'user32::LoadImageW(p 0, w "$PLUGINSDIR\${name}.bmp", i 0, i r3, i r4, i 0x10) p .s'
  Pop $0
  SendMessage $5 0xF7 0 $0
  !insertmacro PX $0 3
  IntOp $3 $3 - $0
  IntOp $4 $4 - $0
  System::Call 'gdi32::CreateRectRgn(i r0, i r0, i r3, i r4) p .r0'
  System::Call 'user32::SetWindowRgn(p r5, p r0, i 1)'
  GetFunctionAddress $0 ${fn}
  nsDialogs::OnClick $5 $0
!macroend

!macro customHeader
Function prettyWhere
  ${If} ${isUpdated}
    Abort
  ${EndIf}
  StrCpy $pzDir $INSTDIR
  InitPluginsDir
  !insertmacro prettyDpi
  nsDialogs::Create 1018
  Pop $pzWhere
  ${If} $pzWhere == error
    Abort
  ${EndIf}
  ; 창이 배경 그림 위를 다시 칠하지 않게 한다 (WS_CLIPCHILDREN)
  System::Call 'user32::GetWindowLongW(p $pzWhere, i -16) i .r0'
  IntOp $0 $0 | 0x2000000
  System::Call 'user32::SetWindowLongW(p $pzWhere, i -16, i r0)'
  ; 기본 창의 단추와 줄은 숨기고, 테두리 없는 창으로 바꿔 화면 가운데에 둔다
  StrCpy $0 0
  ${Do}
    FindWindow $0 "" "" $HWNDPARENT $0
    ${If} $0 = 0
      ${ExitDo}
    ${EndIf}
    ${If} $0 <> $pzWhere
      ShowWindow $0 0
    ${EndIf}
  ${Loop}
  !insertmacro PX $1 440
  !insertmacro PX $2 460
  System::Call 'user32::SetWindowLongW(p $HWNDPARENT, i -16, i 0x82000000)'
  System::Call 'user32::GetSystemMetrics(i 0) i .r3'
  System::Call 'user32::GetSystemMetrics(i 1) i .r4'
  IntOp $3 $3 - $1
  IntOp $3 $3 / 2
  IntOp $4 $4 - $2
  IntOp $4 $4 / 2
  System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i r3, i r4, i r1, i r2, i 0x24)'
  System::Call 'user32::SetWindowPos(p $pzWhere, p 0, i 0, i 0, i r1, i r2, i 0x4)'
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 33, *i 2, i 4)'

  !insertmacro prettyButton install "설치하기" 147 345 260 50 prettyGo
  !insertmacro prettyButton cancel "취소" 33 345 114 50 prettyCancel
  !insertmacro prettyButton change "바꾸기" 317 267 90 44 prettyChange
  !insertmacro PX $1 50
  !insertmacro PX $2 280
  !insertmacro PX $3 250
  !insertmacro PX $4 19
  nsDialogs::CreateControl STATIC 0x54008080 0 $1 $2 $3 $4 "$pzDir"
  Pop $pzPath
  CreateFont $pzFont "맑은 고딕" 9 400
  SendMessage $pzPath 0x30 $pzFont 1
  SetCtlColors $pzPath 0x54403C 0xFFFFFF
  ; 배경 그림은 마지막에 만들어 맨 아래에 깔리게 한다
  !insertmacro prettyPic where
  !insertmacro PX $1 440
  !insertmacro PX $2 460
  nsDialogs::CreateControl STATIC 0x5400000E 0 0 0 $1 $2 ""
  Pop $5
  System::Call 'user32::LoadImageW(p 0, w "$PLUGINSDIR\where.bmp", i 0, i r1, i r2, i 0x10) p .s'
  Pop $0
  SendMessage $5 0x172 0 $0
  nsDialogs::Show
FunctionEnd

Function prettyGo
  Pop $0
  SendMessage $HWNDPARENT 0x408 1 0
FunctionEnd

Function prettyCancel
  Pop $0
  SendMessage $HWNDPARENT 0x111 2 0
FunctionEnd

; 고른 곳 안에 앱 전용 폴더를 만든다. 앱을 지울 때 폴더째 지우므로 고른 폴더를 그대로 쓰지 않는다
Function prettyChange
  Pop $0
  nsDialogs::SelectFolderDialog "혜주어리를 설치할 위치를 골라 주세요" "$pzDir"
  Pop $0
  ${If} $0 == error
  ${OrIf} $0 == ""
    Return
  ${EndIf}
  StrCpy $1 $0 1 -1
  ${If} $1 == "\"
    StrCpy $0 $0 -1
  ${EndIf}
  ${GetFileName} "$0" $1
  ${If} $0 != $INSTDIR
  ${AndIf} $1 != "혜주어리"
    StrCpy $0 "$0\혜주어리"
  ${EndIf}
  StrCpy $pzDir $0
  SendMessage $pzPath 0xC 0 "STR:$pzDir"
FunctionEnd

Function prettyWhereLeave
  ${If} $pzDir != $INSTDIR
    ${DirState} "$pzDir" $0
    ${If} $0 = 1
    ${AndIfNot} ${FileExists} "$pzDir\${APP_EXECUTABLE_FILENAME}"
      MessageBox MB_OK|MB_ICONEXCLAMATION "이 폴더에는 이미 다른 파일이 있어요.$\r$\n다른 위치를 골라 주세요.$\r$\n$\r$\n$pzDir"
      Abort
    ${EndIf}
  ${EndIf}
  ; 쓸 수 있는 곳인지 작은 파일로 확인하고 흔적을 지운다
  ${DirState} "$pzDir" $3
  ClearErrors
  CreateDirectory "$pzDir"
  FileOpen $1 "$pzDir\hyejueori-check.tmp" w
  ${If} ${Errors}
    ${If} $3 = -1
      RMDir "$pzDir"
    ${EndIf}
    MessageBox MB_OK|MB_ICONEXCLAMATION "이 위치에는 설치할 수 없어요.$\r$\n내 폴더나 다른 드라이브를 골라 주세요.$\r$\n$\r$\n$pzDir"
    Abort
  ${EndIf}
  FileClose $1
  Delete "$pzDir\hyejueori-check.tmp"
  ${If} $3 = -1
    RMDir "$pzDir"
  ${EndIf}
  ${GetRoot} "$pzDir" $1
  ${DriveSpace} "$1\" "/D=F /S=M" $2
  ${If} $2 != ""
  ${AndIf} $2 < 600
    MessageBox MB_OK|MB_ICONEXCLAMATION "남은 공간이 부족해요. 600MB 넘게 남은 곳을 골라 주세요."
    Abort
  ${EndIf}
  ClearErrors
  StrCpy $INSTDIR $pzDir
FunctionEnd
!macroend
!endif
