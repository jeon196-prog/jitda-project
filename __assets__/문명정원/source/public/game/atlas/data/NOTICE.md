# 지리 데이터 출처 및 변경 내역

## 원자료
- GSHHG 2.3.6 via `basemap-data` 2.0.0, intermediate coastline/rivers.
- Paul Wessel, Walter H. F. Smith 및 해당 데이터셋 기여자.
- https://www.ngdc.noaa.gov/mgg/shorelines/shorelines.html
- https://pypi.org/project/basemap-data/
- LGPL-3.0-or-later. 라이선스 전문은 `../licenses/COPYING`, `COPYING.LESSER`에 포함.
- 패키지에 포함되어 있던 원자료 `gshhs_i.dat`, `gshhsmeta_i.dat`, `rivers_i.dat`, `riversmeta_i.dat`를 `source/`에 복사해 포함.

## 파생 자료와 변환
- `atlas.json`의 육지/하천 경로는 원자료를 한반도와 요동·만주 남부를 포함하는 화면 범위로 자르고, Lambert azimuthal equal-area (126°E, 39.1°N)로 투영한 후 단순화한 자료입니다. 파생 지리 데이터에도 LGPL-3.0-or-later를 적용합니다.
- 육지 선분 단순화 500m, 하천 단순화 900m. 정밀 항법·측량용 아님.
- 현대 국가 경계 자료를 학급 영토로 사용하지 않았습니다. 지도에 보이는 플레이 경계와 육각 셀, 국가 배정은 새로 만든 가상 게임 규칙입니다.
- 지형 녹색 음영 및 산 기호는 산줄기 방향을 참고하여 그린 장식입니다. 고도 데이터 기반 DEM이 아닙니다.
- 해안선 자료 분해능 및 게임 크기 때문에 작은 섬은 생략될 수 있습니다. 바다·섬의 미표시를 영토 주장의 의미로 해석해서는 안 됩니다.
- 제주도·연안 섬 등 지형은 배경에 남기되, 21개 출발지는 모두 이어진 본토에만 배정했습니다. 바다를 건너야 영토를 확장하는 불리함을 주지 않기 위한 게임상의 선택입니다.
- 현대 대한민국 영토 또는 특정 시대 고구려의 최대 영토를 복원한 지도가 아닙니다.

## 재현
`src/prepare_map.py`에 투영, 지역 자르기, 육각 격자 생성, 연결 검사, 구역 분할, 성장 경로 생성 코드가 모두 포함됩니다.
필요 패키지: basemap==2.0.0, basemap-data==2.0.0, shapely>=2, numpy.

지도 자료를 다른 화면에 재사용할 때 이 출처와 라이선스 고지를 유지하세요.
