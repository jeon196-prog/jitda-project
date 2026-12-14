// All citizen names below are invented occupational nicknames, not reconstructed ancient names.
// Treasure rarities and collection mechanics are game values, not statutory heritage designations.
export const citizenNamingNote = '마을 주민은 당시의 생활을 참고해 만든 창작 인물이에요. 이름은 알아보기 쉽게 붙인 직업과 별칭이며, 실제 고대 이름을 복원한 것이 아니에요.';
export const treasureCollectionNote = '이곳의 보물은 실제 유물을 배우며 모으는 게임 수집품이에요. 국가 지정 종목인 국보·보물이나 실제 유물의 소유를 뜻하지 않아요. 그림은 특징을 단순하게 표현한 게임 그림이며, 실제 모습은 출처에서 확인할 수 있어요.';
export const treasureEraNote = '발견 가능한 단계는 게임의 학습 순서예요. 유물의 실제 제작 시기는 각 카드의 시대 설명을 살펴보세요.';

const S = (label, url) => ({label, url});
const life = {
  village: S('생활 참고 · 국립중앙박물관, 아주 특별한 그곳 움집', 'https://modu.museum.go.kr/explore/video/834'),
  harvest: S('생활 참고 · 국립중앙박물관, 반달돌칼', 'https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=2218&schM=view'),
  pottery: S('생활 참고 · 국립중앙박물관, 고조선의 토기', 'https://vcm.museum.go.kr/MUSEUM/contents/M0201030400.do?relicId=29974&schM=view&showHallId=760'),
  bronze: S('생활 참고 · 국립중앙박물관, 비파형 동검', 'https://www.museum.go.kr/MUSEUM/contents/M0201030400.do?relicId=29833&schM=view&showHallId=760'),
  spinning: S('생활 참고 · 인천광역시 검단선사박물관, 가락바퀴', 'https://www.incheon.go.kr/museum/MU030601/3044396'),
  trade: S('생활 참고 · 우리역사넷, 고조선', 'https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0005_0010'),
  tiles: S('생활 참고 · 국립중앙박물관, 한국 전통 기와의 이해', 'https://www.museum.go.kr/MUSEUM/contents/M0701010000.do?arcId=6365&catCustomType=united&catId=128&schM=view'),
  sea: S('생활 참고 · 우리역사넷, 청해진', 'https://contents.history.go.kr/mobile/eh/view.do?code=&levelId=eh_r0121_0010'),
  celadon: S('생활 참고 · 우리역사넷, 고려청자', 'https://contents.history.go.kr/mobile/eh/view.do?levelId=eh_r0140_0010'),
  map: S('생활 참고 · 국가유산청, 대동여지도', 'https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1121108500200&ctptUid=13921654501511000124')
};
const C = (id,name,era,rarity,title,skills,bio,source) => ({
  id,name,era,rarity,title,skills,bio,status:'fictional',source,namingNote:citizenNamingNote,
  sourceNote:'생활 모습 참고 자료예요. 이 주민의 실존을 알려 주는 기록은 아니에요.'
});
export const citizens = [
  C('cit-garam','농사꾼 가람',0,'common','씨앗을 돌보는 손길',{build:3,farm:5,trade:3,culture:2,research:3},'고조선 시대의 농사짓는 마을을 상상해 만든 주민이에요. 씨앗을 살피고 잘 익은 곡식부터 거두며 이웃과 먹을거리를 나누어요.',life.harvest),
  C('cit-heukson','토기장이 흙손',0,'common','그릇에 담긴 생활',{build:4,farm:2,trade:2,culture:4,research:4},'옛 토기를 빚던 사람들을 떠올리며 만든 주민이에요. 흙을 만져 곡식을 담을 그릇을 만들고 손잡이가 튼튼한지 살펴보아요.',life.pottery),
  C('cit-soldol','나무꾼 솔돌',0,'common','마을의 든든한 기둥',{build:5,farm:3,trade:2,culture:3,research:3},'고조선 시대 마을을 상상해 만든 주민이에요. 집을 짓고 불을 피우는 데 쓸 나무를 마련하며 숲길을 익혀 가요.',life.village),
  C('cit-bau','돌다듬이 바우',0,'common','돌 속의 쓸모를 찾다',{build:5,farm:3,trade:2,culture:2,research:4},'돌을 갈아 도구를 만들던 생활에서 착안한 주민이에요. 돌의 모양과 날을 살피며 농사와 집짓기에 알맞은 도구를 만들어요.',life.harvest),
  C('cit-mulgyeol','어부 물결',0,'common','강가에서 만난 이웃',{build:2,farm:5,trade:4,culture:2,research:3},'물가에서 먹을거리를 구하던 생활을 상상한 주민이에요. 강의 흐름을 살피고 물고기를 잡아 마을에 가져와요.',life.village),
  C('cit-deulsaem','길잡이 들샘',0,'common','마을과 마을을 잇는 길',{build:3,farm:2,trade:5,culture:2,research:4},'이웃 마을을 오가던 사람들을 떠올리며 만든 주민이에요. 강과 언덕을 기억해 물건을 나르는 일행의 길을 안내해요.',life.trade),
  C('cit-silbi','실잣는이 실비',0,'common','작은 실에서 시작된 옷',{build:2,farm:3,trade:3,culture:5,research:3},'가락바퀴로 실을 만들던 생활에서 착안한 주민이에요. 섬유를 꼬아 실을 만들며 옷감에 쓸 재료를 준비해요.',life.spinning),
  C('cit-deundol','짐꾼 든돌',0,'common','함께 옮기는 힘',{build:5,farm:3,trade:4,culture:2,research:2},'마을의 일손을 돕는 사람을 상상한 주민이에요. 나무와 곡식 꾸러미를 옮기고 무거운 짐은 이웃과 힘을 모아 날라요.',life.village),
  C('cit-buldol','청동장이 불돌',0,'rare','뜨거운 불과 섬세한 손',{build:6,farm:3,trade:3,culture:5,research:7},'청동 도구를 만들던 기술자를 상상한 주민이에요. 거푸집과 금속의 성질을 살피며 칼과 장식품을 만들어요. 솜씨와 이름은 게임 설정이에요.',life.bronze),
  C('cit-goun','곡식지기 고운',0,'rare','내일의 씨앗을 지키다',{build:4,farm:8,trade:4,culture:3,research:5},'곡식을 모아 보관하는 생활에서 착안한 주민이에요. 먹을 곡식과 다시 심을 씨앗을 나누고 마을의 먹을거리를 살펴요.',life.village),
  C('cit-neoreun','교역꾼 너른',0,'rare','먼 마을의 소식을 싣다',{build:3,farm:3,trade:8,culture:5,research:5},'고조선의 교역에서 착안한 창작 주민이에요. 다른 마을에 필요한 물건을 알아보고 그릇과 곡식 등 물건을 주고받아요.',life.trade),
  C('cit-maru','집짓는이 마루',0,'rare','비바람을 막는 지혜',{build:8,farm:4,trade:3,culture:4,research:5},'움집의 구조를 참고해 만든 주민이에요. 땅과 기둥, 지붕을 살피며 이웃이 머물 집을 지어요. 마을을 함께 꾸리는 인물이에요.',life.village),
  C('cit-yeonhwa','기와장이 연화',1,'common','지붕 끝에 피어난 꽃',{build:5,farm:2,trade:2,culture:4,research:3},'삼국 시대의 기와 제작을 참고한 주민이에요. 흙을 빚어 지붕을 덮는 기와를 만들고 끝부분에 무늬를 넣어요.',life.tiles),
  C('cit-neoul','뱃사공 너울',2,'common','바닷길을 건너는 용기',{build:3,farm:2,trade:5,culture:3,research:3},'통일신라의 바닷길 교역을 참고한 주민이에요. 배를 살피고 물건을 싣는 일을 도우며 항구와 항구를 이어요.',life.sea),
  C('cit-bichwi','청자장이 비취',3,'rare','흙에서 찾아낸 푸른빛',{build:5,farm:2,trade:4,culture:7,research:6},'고려의 청자 제작을 참고한 창작 주민이에요. 흙과 유약, 가마의 불을 살피며 푸른빛 그릇을 완성하려고 애써요.',life.celadon),
  C('cit-hangil','지도장이 한길',6,'common','길과 물길을 기록하다',{build:3,farm:2,trade:3,culture:3,research:5},'조선 후기의 지도 제작에서 착안한 주민이에요. 산과 강, 고을을 자료에서 살펴보고 지도에 알기 쉽게 옮겨요.',life.map)
];

const T = (id,name,era,period,kind,rarity,description,fact,thinkQuestion,source) => ({
  id,name,era,period,kind,rarity,description,fact,thinkQuestion,source,
  illustrationLabel:'유물을 참고한 게임 그림'
});
export const treasures = [
  T('treasure-bipa','비파형 동검',0,'청동기 시대 · 고조선 관련 문화권','bronze-dagger','epic','비파를 닮은 청동 칼',
    '몸통이 악기 비파를 닮아 붙은 이름이에요. 칼몸과 손잡이를 따로 만들어 맞추었지요. 발견된 장소와 함께 살피면 고조선과 관련된 청동기 문화를 연구할 수 있어요.',
    '칼몸과 손잡이를 따로 만들면 어떤 재료와 기술을 함께 쓸 수 있을까요?',
    S('국립중앙박물관 · 비파형 동검','https://www.museum.go.kr/MUSEUM/contents/M0201030400.do?relicId=29833&schM=view&showHallId=760')),
  T('treasure-misongri','미송리식 토기',0,'청동기 시대 · 고조선 관련 문화권','handled-jar','rare','양쪽 손잡이를 찾는 재미',
    '평안북도 의주 미송리에서 처음 발견되어 붙은 이름이에요. 평평한 바닥과 통통한 몸체, 띠 모양 손잡이가 특징이지요. 비슷한 토기가 나온 지역을 비교하면 옛 문화의 연결을 살필 수 있어요.',
    '손잡이와 평평한 바닥은 그릇을 쓰는 데 어떤 도움을 줄까요?',
    S('국립중앙박물관 · 고조선의 토기','https://vcm.museum.go.kr/MUSEUM/contents/M0201030400.do?relicId=29974&schM=view&showHallId=760')),
  T('treasure-stone-knife','반달돌칼',0,'청동기 시대','stone-knife','common','잘 익은 이삭을 거두는 도구',
    '곡식의 이삭을 거두는 돌 도구예요. 가운데 구멍에 끈을 걸어 손에 끼워 사용했어요. 반달 모양뿐 아니라 네모나 세모처럼 생긴 돌칼도 있었답니다.',
    '농사 도구가 남아 있으면 옛사람들의 어떤 생활을 알아낼 수 있을까요?',
    S('국립중앙박물관 · 반달돌칼','https://www.museum.go.kr/MUSEUM/contents/M0201030300.do?relicId=29898&schM=view&showHallId=760')),
  T('treasure-baekje-incense','백제 금동대향로',1,'백제 · 6~7세기','mountain-incense','legendary','작은 산에 숨은 사람과 동물',
    '향을 피우는 도구에 산과 사람, 동물을 촘촘하게 표현했어요. 꼭대기에는 봉황이 있고 아래에는 용 모양 받침이 있어요. 백제 사람들의 상상력과 금속을 다루는 기술을 함께 보여 주어요.',
    '박물관 사진을 확대해 본다면 어떤 사람이나 동물을 먼저 찾고 싶나요?',
    S('국가유산청 · 백제 금동대향로','https://digital.khs.go.kr/heri/heriDetail.do?ctptUid=13898859699304502862')),
  T('treasure-silla-crown','황남대총 북분 금관',1,'신라 · 5세기','gold-crown','epic','나뭇가지와 사슴뿔을 닮은 장식',
    '경주 황남대총 북쪽 무덤에서 나온 금관이에요. 나뭇가지와 사슴뿔 모양 장식에 곱은옥과 작은 금 장식을 달았어요. 얇은 금판으로 화려한 모습을 만든 솜씨를 살펴보세요.',
    '금관의 장식에서 자연의 어떤 모습을 찾을 수 있나요?',
    S('국립경주박물관 · 황남대총 북분 금관','https://gyeongju.museum.go.kr/kor/html/sub04/0403.html?mode=V&no=5047')),
  T('treasure-horse-vessel','기마 인물형 토기',1,'삼국 시대 · 신라','horse-vessel','rare','말을 탄 사람처럼 생긴 그릇',
    '경주 금령총에서 나온 토기예요. 말과 사람의 옷차림을 표현했으며 속은 비어 있어요. 뒤쪽 구멍으로 물을 넣으면 앞의 긴 주둥이로 나오도록 만들었답니다.',
    '말 모양 그릇만 보고도 당시 옷차림이나 말 장식을 어떻게 알 수 있을까요?',
    S('국립중앙박물관 · 기마 인물형 토기','https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=3802&schM=view')),
  T('treasure-juryeonggu','주령구',2,'통일신라 · 월지 출토','fourteen-dice','rare','네모와 육각형으로 된 주사위',
    '월지에서 발견된 14면체 나무 주사위예요. 각 면의 글을 따라 행동하며 잔치 때 쓰던 놀이도구였어요. 실제 유물은 보존처리 중 소실되어 오늘날에는 복제품으로 모습을 살펴봐요.',
    '우리 반 주사위를 만든다면 면마다 어떤 재미있는 역사 미션을 쓰고 싶나요?',
    S('국립경주박물관 · 주령구 소장품 설명','https://artsandculture.google.com/asset/dice-unknown/IAGd7rsnEZ9DVA?hl=ko')),
  T('treasure-balhae-tile','발해 귀면와',2,'발해 · 상경성 유적 출토','guardian-tile','common','지붕에서 마주 보는 커다란 얼굴',
    '지붕을 장식한 도깨비 얼굴 모양 기와예요. 크게 뜬 눈과 입, 이빨을 표현하고 여러 빛깔의 유약을 발랐어요. 건물의 작은 조각도 발해의 장식과 기술을 알려 주어요.',
    '지붕에 이런 얼굴을 올린 사람들은 무엇을 바라거나 걱정했을까요?',
    S('우리역사넷 · 고구려 문화를 계승한 발해 문화','https://contents.history.go.kr/mobile/eh/view.do?code=ganada&levelId=eh_r0120_0010')),
  T('treasure-sacred-bell','성덕대왕신종',2,'통일신라 · 771년','bronze-bell','legendary','장인의 기술이 담긴 커다란 종',
    '성덕대왕을 기리기 위해 만들기 시작해 771년에 완성한 종이에요. 꼭대기의 용 장식과 몸체의 무늬를 함께 살펴보세요. 크고 무거운 종을 완성하려면 많은 재료와 뛰어난 주조 기술이 필요했어요.',
    '아름다운 무늬와 오래 울리는 소리를 함께 만들려면 무엇을 고민해야 할까요?',
    S('국립경주박물관 · 성덕대왕신종','https://gyeongju.museum.go.kr/kor/html/sub02/0201.html?d_mng_no=14&mng_no=180&mode=V')),
  T('treasure-melon-celadon','청자 참외모양 병',3,'고려 · 12세기 전반','melon-vase','rare','과일과 꽃을 닮은 푸른 그릇',
    '몸체는 참외, 입구는 꽃처럼 표현한 청자예요. 인종의 무덤에서 1146년이라는 연도가 적힌 자료와 함께 나왔어요. 유물이 함께 발견된 자료는 제작 시기를 연구하는 단서가 되어요.',
    '그릇의 모양에 자연물을 담는다면 어떤 과일이나 꽃을 골라 볼까요?',
    S('국가유산청 · 청자 참외모양 병','https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1111100940000&ctptUid=13898859698882502826')),
  T('treasure-lion-celadon','청자 사자 장식 향로',3,'고려 · 12세기 전반','lion-incense','epic','뚜껑 위에 웅크린 사자',
    '뚜껑 위에 사자를 빚어 올린 향로예요. 1123년에 고려에 온 송의 사신 서긍도 사자 모양 향로의 솜씨를 칭찬했어요. 글로 남은 기록과 실제 유물을 함께 비교할 수 있지요.',
    '동물 모양을 얹으면서도 향 연기가 나오게 하려면 어떻게 만들었을까요?',
    S('국립중앙박물관 · 청자 사자 장식 향로','https://www.museum.go.kr/MUSEUM/contents/M0501000000.do?relicRecommendId=16860&schM=view')),
  T('treasure-silver-kundika','청동 은입사 물가풍경무늬 정병',3,'고려 · 12세기','silver-kundika','legendary','금속 병에 펼쳐진 물가 풍경',
    '깨끗한 물을 담는 병에 물새와 버드나무 등 물가 풍경을 표현했어요. 표면에 홈을 판 뒤 가느다란 은선을 끼워 넣는 은입사 기법을 썼어요. 가까이 보면 선으로 만든 풍경을 찾을 수 있답니다.',
    '붓으로 그리는 것과 금속에 은선을 넣는 것은 어떤 점이 다를까요?',
    S('국가유산청 · 청동 은입사 포류수금문 정병','https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1111100920000&ctptUid=13898859698871502825')),
  T('treasure-jikji','직지',4,'고려 · 1377년','printed-book','legendary','글자를 옮겨 찍은 책',
    '1377년 청주 흥덕사에서 금속활자로 찍은 불교 책이에요. 지금 전하는 금속활자본은 하권 한 책으로 프랑스 국립도서관에 있어요. 금속활자는 글자를 따로 만들어 여러 책에 다시 쓸 수 있는 인쇄 기술이에요.',
    '책 한 장을 통째로 새기는 것과 글자를 따로 만들어 조합하는 것은 어떻게 다를까요?',
    S('청주고인쇄박물관 직지글로벌 · 직지의 구성','https://www.globaljikji.org/home/sub.do?menukey=3202')),
  T('treasure-crane-maebyeong','청자 상감운학문 매병',4,'고려 · 12세기 후반','crane-vase','epic','푸른 그릇 위를 날아가는 학',
    '간송미술관 소장 매병으로 구름과 학 무늬가 있어요. 무늬를 파고 다른 색 흙을 메우는 상감 기법을 사용했어요. 둥근 무늬 안팎에서 학이 어느 방향으로 나는지 살펴보세요.',
    '그릇을 돌려 보면서 무늬가 반복되는 규칙을 찾을 수 있을까요?',
    S('국가유산청 · 청자 상감운학문 매병','https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaAsno=0000680000000&ccbaCpno=1111100680000&ccbaCtcd=11&ccbaKdcd=11&pageNo=1_1_1_0')),
  T('treasure-najeon-box','나전 경함',4,'고려 후기','shell-box','rare','조개껍데기가 반짝이는 책 상자',
    '불교 경전을 보관하던 나무 상자예요. 얇게 가공한 조개껍데기로 무늬를 붙이는 나전 기법으로 장식했어요. 작은 조각들이 모여 빛나는 무늬를 이루어요.',
    '소중한 책을 오래 보관하려면 상자를 어떻게 만들어야 할까요?',
    S('국립중앙박물관 · 나전경함','https://www.museum.go.kr/MUSEUM/contents/M0505000000.do?relicId=17027&schM=view&searchId=search')),
  T('treasure-hunminjeongeum','훈민정음 해례본',5,'조선 · 1446년','hangul-book','legendary','새 문자의 원리를 설명한 책',
    '새로 만든 문자 훈민정음의 뜻과 원리, 쓰는 방법을 설명한 책이에요. 1446년에 목판으로 찍어 펴냈어요. 문자 자체와 그 문자를 설명한 책을 구분해서 살펴보세요.',
    '새 글자를 처음 배우는 사람을 위해 설명서에 어떤 내용을 넣어야 할까요?',
    S('국가유산청 · 훈민정음 해례본','https://www.heritage.go.kr/heri/html/HtmlPage.do?pageNo=1_1_2_0&pg=%2Funesco%2FMemHeritage%2FMemHeritage_01.jsp')),
  T('treasure-star-chart','천상열차분야지도 각석',5,'조선 · 1395년','star-stone','epic','밤하늘을 돌에 새긴 지도',
    '조선 태조 때 별자리를 돌에 새겨 만든 천문도예요. 하늘의 별을 일정한 위치와 관계에 따라 나타냈어요. 종이에 그린 지도와 돌에 새긴 지도가 각각 무엇을 오래 전할 수 있는지 생각해 보세요.',
    '밤하늘을 함께 기록하면 농사와 달력을 만드는 데 어떤 도움이 될까요?',
    S('국가유산청 · 천상열차분야지도 각석','https://www.heritage.go.kr/heri/cul/culSelectDetail.do?ccbaCpno=1111102280000&pageNo=1_1_1_1')),
  T('treasure-fish-flask','분청사기 물고기무늬 편병',5,'조선 전기 · 16세기','fish-flask','rare','납작한 그릇에서 헤엄치는 물고기',
    '배 부분을 앞뒤로 납작하게 만든 병이에요. 바탕에 흰 흙을 바르고 선을 새겨 물고기 무늬를 표현했어요. 빠르고 힘찬 선에서 그릇을 꾸민 장인의 손길을 느낄 수 있어요.',
    '물고기가 움직이는 것처럼 보이는 부분은 어디인가요?',
    S('국가유산청 · 분청사기 음각어문 편병','https://m.khs.go.kr/public/commentary/culSelectDetail.do?VdkVgwKey=11%2C01780000%2C11&pageNo=77010000')),
  T('treasure-moon-jar','백자 달항아리',6,'조선 후기 · 17세기 말~18세기 전반','moon-jar','epic','위와 아래를 이어 만든 둥근 달',
    '희고 둥근 모습이 달을 떠올리게 하는 큰 항아리예요. 몸체의 위와 아래를 따로 빚어 이어 붙였어요. 완벽한 원이 아닌 자연스러운 둥근 모양도 이 그릇의 특징이에요.',
    '두 부분을 이어 붙인 흔적은 만드는 방법을 어떻게 알려 줄까요?',
    S('국립중앙박물관 · 백자 달항아리','https://www.museum.go.kr/MUSEUM/contents/M0201080100.do?relicId=26277&schM=view&showHallId=757')),
  T('treasure-sundial','앙부일구',6,'전시 유물: 조선 후기 · 17세기 후반~18세기 전반','bowl-sundial','rare','그림자가 알려 주는 시간',
    '솥처럼 오목한 면에 드리운 그림자로 시각과 계절을 읽는 해시계예요. 처음 만든 때는 세종 때인 1434년이지만, 여기서 참고한 현존 유물은 조선 후기 작품이에요. 발명 시기와 남아 있는 물건의 제작 시기는 다를 수 있어요.',
    '구름이 짙게 끼거나 밤이 되면 이 시계에는 어떤 어려움이 생길까요?',
    S('국가유산청 · 앙부일구','https://digital.khs.go.kr/heri/heriDetail.do?ctptUid=13903520028848000067')),
  T('treasure-daedong-map','대동여지도',6,'조선 · 1861년','folding-map','legendary','접었다 펼치는 우리 땅',
    '김정호가 만든 지도로, 전국을 남북 방향으로 22개 부분으로 나누어 접게 만들었어요. 펼쳐서 이어 놓으면 전국의 모습을 볼 수 있어요. 산과 강, 길을 지도 기호와 함께 읽어 보세요.',
    '큰 지도를 여러 부분으로 접게 만들면 가지고 다닐 때 어떤 점이 좋을까요?',
    S('국가유산청 · 대동여지도','https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1121108500200&ctptUid=13921654501511000124')),
  T('treasure-imperial-seal','대한제국 고종 황제어새',7,'대한제국 시기','imperial-seal','rare','편지에 남긴 황제의 뜻',
    '고종이 외국에 보낸 친서에 사용한 인장이에요. 대한제국의 주권을 지키려 한 외교 활동을 알려 주는 자료예요. 도장의 크기와 글씨, 찍힌 문서를 함께 살피면 그 쓰임을 알 수 있어요.',
    '편지에 도장을 찍는 것은 받는 사람에게 어떤 뜻을 전할까요?',
    S('국립고궁박물관 · 대한제국 고종 황제어새','https://www.gogung.go.kr/ebook/access/ecatalogt.jsp?Dir=7&callmode=admin&catimage=&eclang=ko&start=22&um=s')),
  T('treasure-independence-paper','3·1 독립선언서',7,'일제강점기 · 1919년','declaration-paper','epic','독립의 뜻을 널리 전한 기록',
    '1919년 3월 1일 민족대표 33인의 이름으로 발표된 독립선언서예요. 인쇄한 선언서는 여러 지역에 전해져 독립의 뜻을 알렸어요. 종이 한 장이 많은 사람의 생각과 행동을 잇는 자료가 되었어요.',
    '많은 사람이 같은 글을 읽고 뜻을 나누면 어떤 변화가 생길까요?',
    S('국가기록원 · 3·1운동 관련 독립선언서류','https://theme.archives.go.kr/next/nationalArchives/subPage/nationalArchives11.do')),
  T('treasure-hangul-typewriter','송기주 네벌식 타자기',7,'일제강점기 · 1930년대','hangul-typewriter','legendary','한글을 기계로 쓰려는 도전',
    '송기주가 한글을 기계로 쓰기 위해 만든 타자기예요. 글쇠를 눌러 자음과 모음을 모아 쓰도록 고안했어요. 오늘날 한글 자판이 있기까지 어떤 시도들이 있었는지 보여 주어요.',
    '자음과 모음을 한 글자로 모아 쓰는 한글에는 어떤 자판이 편리할까요?',
    S('국립한글박물관 · 송기주 타자기','https://www.hangeul.go.kr/webzine/202203/sub2_1.html'))
];

// Avatar props represent the player's collectible game version, not possession of the original relic.
const equipment = {
  'treasure-bipa': {equipSlot:'hand',equipmentKind:'bronze-dagger'},
  'treasure-silla-crown': {equipSlot:'head',equipmentKind:'gold-crown'},
  'treasure-jikji': {equipSlot:'hand',equipmentKind:'printed-book'},
  'treasure-hunminjeongeum': {equipSlot:'hand',equipmentKind:'hangul-book'},
  'treasure-daedong-map': {equipSlot:'hand',equipmentKind:'folding-map'},
  'treasure-imperial-seal': {equipSlot:'hand',equipmentKind:'imperial-seal'},
  'treasure-independence-paper': {equipSlot:'hand',equipmentKind:'declaration-paper'}
};
for (const treasure of treasures) if (equipment[treasure.id]) Object.assign(treasure,equipment[treasure.id]);

export default {citizens,treasures,citizenNamingNote,treasureCollectionNote,treasureEraNote};
