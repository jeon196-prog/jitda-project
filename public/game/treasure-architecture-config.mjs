/** A collected architectural treasure unlocks one independent village replica.
 * The collected treasure and its three exhibition slots remain untouched.
 * Extend by adding a stable ID; never convert an existing treasure record.
 */
export const TREASURE_ARCHITECTURE=Object.freeze([
  Object.freeze({id:'treasure-gyeongcheonsa-replica',treasureId:'treasure-gyeongcheonsa',
    name:'경천사 십층석탑 모형',kind:'ten-story-pagoda',era:4,
    cost:Object.freeze({stone:40,wood:24,coin:16}),ability:'build',requirement:3,culture:14,
    fact:'발견한 경천사 십층석탑에서 영감을 얻은 마을용 복제 모형이에요. 열 층의 돌탑과 경내를 꾸미며, 원래 보물은 보관하거나 전시할 수 있어요.',
    question:'층층이 쌓은 돌과 조각에는 어떤 이야기가 담겨 있을까요?'}),
]);
