export const systemCardFont = 'system-ui, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
const pretendardName = 'Pretendard Variable';
export const pretendardCardFont = `"${pretendardName}", ${systemCardFont}`;
export const fontFallbackMs = 1500;

let fontLoad: Promise<void> | undefined;

export function loadCardFont() {
  fontLoad ??= (async () => {
    const url = new URL('pretendard/dist/web/variable/woff2/PretendardVariable.woff2', import.meta.url);
    const face = new FontFace(pretendardName, `url("${url.href}") format("woff2")`, {
      style: 'normal',
      weight: '45 920',
    });
    // 준비된 글꼴만 등록해 미리보기와 저장이 중간에 다른 글꼴을 쓰지 않게 합니다.
    document.fonts.add(await face.load());
  })();
  return fontLoad;
}
