import { esc } from './util.js';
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
<h2>링크와 열쇠를 구별해</h2><p>공유를 눌러 주소를 만들고 열쇠는 따로 보관해. 친구에게는 링크만 보내면 돼. 열쇠를 가진 사람은 공간을 수정하고 편지도 읽을 수 있어. 열쇠를 잃어버려도 들어와 있는 기기가 있으면 설정에서 새 열쇠를 받을 수 있어. 모든 기기에서 나와 버렸으면 찾을 방법이 없어.</p>
<h2>카톡과 인스타그램으로 보내기</h2><p>공유를 누르고 보낼 곳을 고르면 돼. 처음 한 번만 주소를 정해. 스토리를 누르면 세로 사진이 만들어지고 링크도 같이 복사돼서, 스토리의 링크 스티커에 붙여 넣으면 돼. 사진은 새로 찍기로 바꿀 수 있어.</p>
<h2>공개 범위와 데이터</h2><p>주소를 만들면 물건, 사진, 캐릭터, 소개와 시간대가 서버에 저장돼. 검색 노출을 꺼도 주소를 아는 사람은 볼 수 있어. 얼굴 사진과 학교, 연락처 같은 정보는 공개하기 전에 꼭 확인해.</p>
<p>돌은 한 브라우저에서 공간마다 한국 시간 기준 하루에 하나씩 얹을 수 있어. 중복 확인을 위해 브라우저에 임의 식별자를 저장해. 받은 편지는 열쇠로 확인해. 알림을 켜면 기기의 푸시 주소가 저장될 수 있어. 음악 검색어는 Apple로 전달돼. 공간과 편지는 Supabase에 저장되고 Vercel이 웹 요청을 처리해.</p>
<p>내 공간에서 검색 노출을 바꾸거나 공간 지우기로 서버의 공간과 사진, 편지를 지울 수 있어. 이미 공유한 이미지나 검색 서비스에 남은 미리보기는 바로 사라지지 않을 수 있어. 서버를 지난 사진 사본은 하루 안에 사라져.</p>
<p>이젤에 거는 사진은 원본이 아니라 그림으로 바뀐 것만 올라가고, 한 공간에 16장까지야. 걸어 다닌 길은 저장하지 않고 마지막에 있던 자리만 남아.</p>
<p><a href="/privacy">개인정보 처리방침</a></p>
<footer><a href="/">들판으로 가기 →</a></footer></main></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } },
  );
}
// 개인정보 처리방침. 여기 적은 것은 worker/의 코드가 실제로 하는 일과 같아야 함: 저장하는 것을 바꾸면 같이 고칠 것
//   운영자 이름·연락처·서버 지역은 환경 변수 OPERATOR, CONTACT, DB_REGION
export function privacy(url, env) {
  const row = (a, b, c) => `<tr><th>${a}</th><td>${b}</td><td>${c}</td></tr>`,
    who = esc(env.OPERATOR || 'MyLiminal 운영자'),
    mail = env.CONTACT ? esc(env.CONTACT) : '준비 중입니다',
    region = env.DB_REGION ? ` (서버 위치: ${esc(env.DB_REGION)})` : '';
  return new Response(
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>개인정보 처리방침 | MyLiminal</title><link rel="canonical" href="${url.origin}/privacy"><link rel="icon" href="/icon-192.png">
<style>body{background:#f5f8f1;color:#21392e;font:16px/1.75 system-ui;word-break:keep-all;margin:0}main{max-width:720px;padding:38px 24px 80px;margin:auto}h1{font-size:28px;line-height:1.35}h2{font-size:19px;margin:34px 0 4px}p,ul{margin:6px 0 16px}ul{padding-left:20px}a{color:#27694c;font-weight:700}.t{overflow-x:auto}table{border-collapse:collapse;width:100%;min-width:560px;font-size:14.5px;line-height:1.55}th,td{border-bottom:1px solid #21392e22;padding:10px 12px 10px 0;text-align:left;vertical-align:top}th{width:24%}</style>
<main><a href="/">MyLiminal</a><h1>개인정보 처리방침</h1>
<p>MyLiminal은 이름, 전화번호, 이메일을 받지 않습니다. 내 주소를 만들면 아래 내용이 서버에 저장됩니다.</p>
<h2>1. 저장하는 것</h2><div class="t"><table>
<tr><th>항목</th><td><b>쓰는 곳</b></td><td><b>지우는 때</b></td></tr>
${row('주소, 열쇠의 해시값', '내 공간인지 확인. 열쇠 원문은 저장하지 않습니다', '공간을 지울 때. 만들고 한 번도 저장하지 않으면 7일 뒤')}
${row('별명, 한 줄 소개, 정령 모습, 얼굴에 그린 그림', '공간을 찾아온 사람에게 보여 줌', '고치거나 공간을 지울 때')}
${row('놓은 물건, 사진, 영상 주소, 고른 노래와 메모', '공간을 찾아온 사람에게 보여 줌', '고치거나 공간을 지울 때. 물건에서 뺀 사진은 다음 저장 때')}
${row('시간대, 마지막에 앉은 자리와 저장한 때', '주인이 사는 곳의 낮과 밤, 앉아 있는 모습을 보여 줌', '공간을 지울 때')}
${row('받은 편지와 보낸 이 이름', '공간 주인만 읽음', '주인이 편지를 지우거나 공간을 지울 때')}
${row('알림을 받을 기기 주소', '새 편지 알림 (켰을 때만)', '알림을 끄거나 공간을 지울 때')}
${row('다녀간 횟수, 돌 개수, 지금 보는 기기의 임의 번호', '횟수와 접속자 수 표시', '횟수는 공간을 지울 때, 임의 번호는 하루 안에')}
${row('접속 IP를 되돌리기 어렵게 바꾼 값', '도배와 열쇠 맞히기 막기, 중복 신고 확인', '도배 방지용은 기간이 끝나고 하루 안에, 신고 기록은 공간을 지울 때')}
</table></div>
<h2>2. 기기에 두는 것</h2><p>로그인 쿠키(최대 1년, 쓰는 동안 늘어남)와 꾸미던 내용을 브라우저에 둡니다. 광고나 추적에는 쓰지 않습니다. 브라우저 설정에서 지울 수 있고, 지우면 열쇠로 다시 들어와야 합니다.</p>
<h2>3. 대신 처리하는 곳</h2><ul>
<li>Supabase, Inc.: 위 내용을 보관하는 데이터베이스${region}</li><li>Vercel Inc.: 웹 요청 전달. 접속 IP와 요청 기록이 남을 수 있습니다</li></ul>
<p>두 회사는 미국 회사이고, 서비스를 쓰는 동안 인터넷으로 전달됩니다. 원하지 않으면 주소를 만들지 않고 이 기기에서만 꾸밀 수 있습니다.</p>
<p>기능을 쓸 때만 닿는 곳: 노래를 찾으면 검색어가 Apple로, 영상을 틀면 접속 정보가 YouTube로, 카카오톡 공유를 쓰면 공유 내용이 카카오로 갑니다. 알림은 쓰는 브라우저의 알림 서버(Apple, Google, Mozilla, Microsoft)를 지납니다.</p>
<h2>4. 공개 범위</h2><p>주소를 아는 사람은 누구나 공간, 사진, 소개를 볼 수 있습니다. 검색에 나오게 하는 것은 따로 켜야 합니다. 개인정보를 팔거나 광고에 넘기지 않습니다.</p>
<h2>5. 내 권리</h2><p>스페이스 설정에서 언제든 내용을 고치고, <b>공간 지우기</b>로 공간, 사진, 편지, 알림 정보를 서버에서 바로 지울 수 있습니다. 전송용으로 잠시 복사된 사진은 하루 안에 사라집니다. 지우면 되살릴 수 없습니다. 열쇠를 잃었거나 다른 사람의 공간에 내 정보가 있으면 그 공간의 <b>신고</b>나 아래 문의처로 알려 주세요.</p>
<h2>6. 만 14세 미만</h2><p>만 14세 미만은 주소를 만들 수 없습니다. 이름을 받지 않아 나이를 직접 확인하지는 못하며, 만 14세 미만이 만든 공간임을 알게 되면 지웁니다.</p>
<h2>7. 지키는 방법</h2><p>열쇠는 해시값만 저장하고, 로그인 쿠키는 화면의 스크립트가 읽을 수 없게 합니다. 모든 연결은 암호화되고, 데이터베이스는 서버만 접근할 수 있습니다.</p>
<h2>8. 문의</h2><p>개인정보 보호책임자: ${who}<br>연락처: ${mail}</p>
<p>해결되지 않으면 개인정보침해신고센터(국번 없이 118, privacy.kisa.or.kr)에 도움을 청할 수 있습니다.</p>
<h2>9. 바뀔 때</h2><p>저장하는 것이나 쓰는 곳이 바뀌면 시행 전에 이 페이지에 알립니다.</p></main></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8' } },
  );
}
