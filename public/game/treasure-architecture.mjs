import {TREASURE_ARCHITECTURE} from './treasure-architecture-config.mjs';

/** The same derived definitions are appended on server and browser. */
export function treasureArchitectureDefinitions(treasures=[]){
  const known=new Map((Array.isArray(treasures)?treasures:[]).map(treasure=>[treasure.id,treasure]));
  return TREASURE_ARCHITECTURE.filter(config=>known.has(config.treasureId)).map(config=>{
    const treasure=known.get(config.treasureId);
    return {id:config.id,name:config.name,era:config.era,kind:config.kind,cost:{...config.cost},
      ability:config.ability,requirement:config.requirement,culture:config.culture,unique:true,
      requiredTreasureId:config.treasureId,fact:config.fact,question:config.question,
      source:treasure.source?{...treasure.source}:undefined,illustrationLabel:'보물을 참고한 마을 건축 모형'};
  });
}

export function ownedTreasureArchitecture(nation,building){
  return !!building?.requiredTreasureId&&Array.isArray(nation?.treasures)&&nation.treasures.some(treasure=>treasure?.id===building.requiredTreasureId);
}

export function isTreasureArchitecture(building){return typeof building?.requiredTreasureId==='string';}
