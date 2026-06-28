# 이지바로 서블릿 학습 포털 GitHub Pages 배포 가이드

이 프로젝트는 서버 사이드 동작(Java, DB)을 시뮬레이터로 완벽히 구현한 **순수 프론트엔드 정적 웹 애플리케이션(Static Web App)**이므로, GitHub Pages를 통해 클릭 몇 번만으로 무료 배포할 수 있습니다.

이미 이 폴더(`servlet-study-web`)에서 로컬 Git 저장소 초기화 및 최초 커밋 생성이 완료되었습니다. 아래 단계를 따라 GitHub에 코드를 올리고 배포를 완료해 보세요!

---

## 1단계: GitHub에 빈 저장소 생성하기

1. [GitHub](https://github.com)에 로그인합니다.
2. 우측 상단의 **[+]** 버튼을 클릭하고 **New repository**를 누릅니다.
3. **Repository name**에 `servlet-study-web`을 입력합니다.
4. **Description**(설명)은 비워두거나 원하는 설명을 적으세요.
5. **Public**을 선택합니다. (GitHub Pages 무료 배포는 공개 저장소여야 합니다.)
6. **Initialize this repository with:** 아래의 체크박스들(README, .gitignore, license)은 **모두 체크하지 않은 상태**로 둡니다. (빈 저장소로 유지)
7. 하단의 **Create repository** 버튼을 클릭합니다.

---

## 2단계: 로컬 코드를 GitHub 저장소로 푸시(Push)하기

터미널(또는 Git Bash, VS Code 내장 터미널 등)에서 아래 명령어를 순서대로 실행합니다.

```bash
# 1. GitHub 원격 저장소(Remote) 주소 연결
# (아래 주소의 <your-github-username> 부분은 실제 본인의 GitHub 계정명으로 변경해 주세요)
git remote add origin https://github.com/<your-github-username>/servlet-study-web.git

# 2. 메인 브랜치로 코드 전송
git push -u origin main
```

---

## 3단계: GitHub Pages 기능 활성화하기

1. 방금 푸시를 완료한 GitHub 저장소 페이지 상단의 탭 중 **Settings** (톱니바퀴 아이콘)를 클릭합니다.
2. 왼쪽 사이드바 메뉴에서 **Code and automation** -> **Pages** 항목을 클릭합니다.
3. **Build and deployment** 섹션의 **Source**에서 **Deploy from a branch**를 선택합니다.
4. **Branch** 설정에서 `None`으로 되어 있는 드롭다운을 클릭하여 `main` 브랜치로 변경합니다. (폴더 경로는 `/ (root)` 상태 그대로 유지)
5. 바로 옆의 **Save** 버튼을 클릭합니다.

---

## 4단계: 배포 확인하기

1. **Save**를 누르면 GitHub가 자동으로 배포 파이프라인을 가동합니다. (약 1~2분 소요)
2. 페이지를 새로고침하면 Settings -> Pages 탭 상단에 **"Your site is live at ..."** 이라는 문구와 함께 무료 배포된 도메인 링크가 표시됩니다.
3. 생성된 링크 형식:
   `https://<your-github-username>.github.io/servlet-study-web/`

이제 이 링크를 통해 어디서나 무료로 사이트에 접속하실 수 있습니다!
