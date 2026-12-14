// One source for the version shown before and after entering the game.
export const RELEASE_INFO=Object.freeze({version:'v11',stage:'정식',description:'문명정원 v11 · 문명 계승·나만의 역사관·선생님 학생 접속 현황'});

export function releaseLabel(info=RELEASE_INFO){return `${info.version} · ${info.stage}`;}

export function showReleaseInfo(page){
  const badge=page?.getElementById('release-info');
  if(!badge)return false;
  badge.textContent=releaseLabel();
  badge.title=RELEASE_INFO.description;
  badge.setAttribute('aria-label',`문명정원 버전 ${releaseLabel()}`);
  badge.hidden=false;
  return true;
}

if(typeof document!=='undefined')showReleaseInfo(document);
