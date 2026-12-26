export function help(url) {
  return new Response(
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>3D 공간 만들기와 친구 초대 방법 | MyLiminal</title>
<meta name="description" content="사진과 음악으로 들판 꾸미기, 친구에게 초대 링크 보내기, 우편함과 열쇠 사용법을 알아보세요.">
<link rel="canonical" href="${url.origin}/help"><link rel="icon" href="/icon-192.png">
<style>body{background:#f5f8f1;color:#21392e;font:17px/1.75 system-ui;word-break:keep-all;margin:0}main{max-width:650px;padding:38px 24px 80px;margin:auto}img{width:100%;border-radius:24px}h1{font-size:30px;line-height:1.35}h2{font-size:21px;margin:34px 0 4px}p{margin:6px 0 18px}a{color:#27694c;font-weight:700}footer a{display:inline-block;margin-top:18px;padding:12px 22px;border-radius:40px;background:#21563f;color:white;text-decoration:none}</style>
<main><a href="/">MyLiminal</a><h1>나만의 3D 들판에 친구를 초대하는 법</h1>
<img src="/og.jpg" alt="MyLiminal의 들판" width="1200" style="height:auto">
<h2>들판을 걸어 봐</h2><p>휴대폰에서는 왼쪽을 끌어 걷고 오른쪽을 끌어 주위를 둘러봐. 컴퓨터에서는 WASD와 마우스를 쓰면 돼.</p>
<h2>이젤에는 사진을, 라디오에는 노래를</h2><p>꾸미기를 열고 물건을 들판으로 끌어다 놔. 라디오 말풍선에서 제목이나 가수를 검색하면 노래와 짧은 메모를 남길 수 있어. 꾸미기를 끝내고 말풍선을 누르면 어떤 노래인지 볼 수 있어.</p>
<h2>링크와 열쇠를 구별해</h2><p>공유를 눌러 주소를 만들고 열쇠는 따로 보관해. 친구에게는 링크만 보내면 돼. 열쇠를 가진 사람은 공간을 수정하고 편지도 읽을 수 있어. 잃어버린 열쇠는 복구할 수 없어.</p>
<h2>카톡과 인스타그램으로 보내기</h2><p>공유를 누르고 보낼 곳을 고르면 돼. 처음 한 번만 주소를 정해. 스토리를 누르면 세로 사진이 만들어지고 링크도 같이 복사돼서, 스토리의 링크 스티커에 붙여 넣으면 돼. 사진은 새로 찍기로 바꿀 수 있어.</p>
<h2>공개 범위와 데이터</h2><p>주소를 만들면 물건, 사진, 캐릭터, 소개와 시간대가 서버에 저장돼. 검색 노출을 꺼도 주소를 아는 사람은 볼 수 있어. 얼굴 사진과 학교, 연락처 같은 정보는 공개하기 전에 꼭 확인해.</p>
<p>돌은 한 브라우저에서 공간마다 한국 시간 기준 하루에 하나씩 얹을 수 있어. 중복 확인을 위해 브라우저에 임의 식별자를 저장해. 받은 편지는 열쇠로 확인해. 알림을 켜면 기기의 푸시 주소가 저장될 수 있어. 음악 검색어는 Apple로 전달돼. 공간과 편지는 Supabase에 저장되고 Vercel이 웹 요청을 처리해.</p>
<p>내 공간에서 검색 노출을 바꾸거나 공간 지우기로 서버의 공간과 사진, 편지를 지울 수 있어. 이미 공유한 이미지나 검색 서비스에 남은 미리보기는 바로 사라지지 않을 수 있어. 서버를 지난 사진 사본은 하루 안에 사라져.</p>
<p>이젤에 거는 사진은 원본이 아니라 그림으로 바뀐 것만 올라가고, 한 공간에 16장까지야. 걸어 다닌 길은 저장하지 않고 마지막에 있던 자리만 남아.</p>
<footer><a href="/">들판으로 가기 →</a></footer></main></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } },
  );
}
