// 결말 4종. 기획서 결말 조건표와 같다.
import type { Ending, State } from '../state';

export const ENDING_TITLE: Record<Ending, string> = {
  honest: '정직한 조약',
  'false-peace': '거짓 위의 평화',
  breakdown: '결렬',
  exile: '통역사 추방',
};

export function endingText(e: Ending, s: State): string[] {
  const village = {
    unknown: '',
    lost: '국경 마을 터는 무르 공병 주둔지가 된다.',
    shared: '국경 마을 터는 양쪽이 짐을 반씩 지는 땅으로 남는다.',
    kept: '국경 마을 터는 어느 쪽 땅도 아닌 채로 남는다.',
  }[s.village];
  switch (e) {
    case 'honest': return [
      '조약문 마지막 장에 ‘짐을 반씩 진다’는 문구가 들어간다. 두 대표가 국경선 위 서명대에서 차례로 서명한다.',
      village,
      s.graves ? '마을 터 뒤편의 무르 전사자 묘지는 그대로 두기로 했다. 하칸이 서명 뒤 처음으로 지도통을 내려놓는다.' : '',
      s.doranConfess ? '도란이 짐 하나를 나루에게 건넨다. “그날 못 진 짐, 이번엔 반은 내가 질게.”' : '도란이 짐 하나를 나루에게 건넨다. “반은 내가 질게.”',
      s.accomplice ? '테오는 ‘테오 사렌’으로 서명한다. 회의록 마지막 장 여백에 한 줄이 남는다. “통역사는 내 펜만 봤다.”' : '테오가 회의록 마지막 장에 서명한다. ‘기록관 테오 바스.’ 처음 써 보는 아버지의 성이다.',
    ];
    case 'false-peace': return [
      '조약은 맺어진다. 하지만 조문 곳곳이 나루가 바꿔 옮긴 문장이다.',
      village,
      s.accomplice ? '테오가 두 회의록 중 한 권을 난로에 넣는다. “이건 우리 둘만 아는 걸로 하죠.”' : '서명이 끝난 뒤 테오가 회의록 한 장을 나루에게만 보여 주고 접어 넣는다.',
    ];
    case 'breakdown': return [
      s.walkouts >= 2 ? '두 번이나 자리를 박찬 대표단은 끝내 서명대 앞에 서지 않는다.' : '합의된 의제가 너무 적다. 서명할 조약문이 완성되지 않았다.',
      '한쪽 대표단이 먼저 열차에 오른다. 국경선 위에 서명되지 않은 조약문만 남는다.',
      village,
    ];
    case 'exile': return [
      '아침, 테오가 두 회의록을 나란히 펼친다. 바뀐 문장마다 붉은 줄이 그어져 있다.',
      '나루는 대합실에 들어가지 못한다. 다른 통역사가 협상을 마무리한다.',
    ];
  }
}
