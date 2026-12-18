// Both the Foundation cards and the ALV walkthrough use these fragments.
// Keep ABAP * comments in column one even inside a FORM.
window.CodeWikiAlvTemplate = Object.freeze({
  includes: `INCLUDE : zbc405_process_top,
          zbc405_process_o01,
          zbc405_process_i01,
          zbc405_process_f01,
          zbc405_process_e01.`,
  events: `SELECT-OPTIONS :
  so_car FOR gs_data-<FIELD_1> NO-EXTENSION NO INTERVALS, " DEFAULT 'AA'
  so_con FOR gs_data-<FIELD_2> NO-EXTENSION NO INTERVALS, " DEFAULT '0017'
  so_fdt FOR gs_data-<FIELD_3> NO-EXTENSION NO INTERVALS. " DEFAULT '20260528'

INITIALIZATION.

AT SELECTION-SCREEN OUTPUT.

AT SELECTION-SCREEN.

START-OF-SELECTION.`,
  refs: `*화면 생성용
DATA:
  go_container TYPE REF TO cl_gui_custom_container, "container 변수
  go_alv_grid  TYPE REF TO cl_gui_alv_grid. "alv grid 변수`,
  options: `*디자인용
DATA:
  gs_variant TYPE disvariant, "layout 저장 가능용
  gs_layout  TYPE lvc_s_layo, "레이아웃 조절용
  gt_sort    TYPE lvc_t_sort, "정렬용
  gs_itcol   TYPE lvc_s_scol, "칼럼 디자인용
  gt_uifunc  TYPE ui_functions. "바 펑션 조절용`,
  rowType: `TYPES: BEGIN OF ts_data.
         INCLUDE TYPE <DDIC_TYPE>.
TYPES:   light    TYPE char1,
         color    TYPE char4,
         itab_col TYPE lvc_t_scol,
       END OF ts_data.`,
  table: `DATA: gt_data TYPE TABLE OF ts_data,
      gs_data LIKE LINE OF gt_data.`,
  select: `  SELECT *
    FROM <DB_TABLE>
    INTO CORRESPONDING FIELDS OF TABLE gt_data
    WHERE <FIELD_1> IN so_car
      AND <FIELD_2> IN so_con
      AND <FIELD_3> IN so_fdt.`,
  light: `    IF gs_data-<VALUE_FIELD> >= 30.
      gs_data-light = '1'.
    ELSEIF gs_data-<VALUE_FIELD> >= 10.
      gs_data-light = '2'.
    ELSE.
      gs_data-light = '3'.
    ENDIF.`,
  rowColor: `    IF gs_data-<FLAG_FIELD> = 'X'.
      gs_data-color = 'C' && 701.
    ENDIF.`,
  cellColor: `    IF gs_data-<CELL_FIELD> = 'F'.
      gs_itcol-fname = '<CELL_FIELD>'.
      gs_itcol-color-col = col_total.
      gs_itcol-color-int = 1.
      gs_itcol-color-inv = 0.
      APPEND gs_itcol TO gs_data-itab_col.
    ENDIF.`,
  layout: `  gs_layout-grid_title = '<GRID_TITLE>'. "제목
  gs_layout-zebra = 'X'. "격자 색깔
  gs_layout-cwidth_opt = 'X'. "컬럼 너비 자동 조절
*  gs_layout-no_toolbar = 'X'. "툴바 없애기
*  gs_layout-no_headers = 'X'. "헤더 없애기
*  gs_layout-totals_bef = 'X'. "토탈을 맨앞에 표시하기
*  gs_layout-no_hgridln = 'X'. "수평선 없애기
*  gs_layout-no_vgridln = 'X'. "수직선 없애기`,
  displayFields: `  gs_layout-excp_fname = 'LIGHT'. "아이콘 표시를 위해 만든 필드 명시
  gs_layout-excp_led = 'X'. "아이콘 바꾸기
  gs_layout-info_fname = 'COLOR'.
  gs_layout-ctab_fname = 'ITAB_COL'.`,
  sort: `  DATA ls_sort TYPE lvc_s_sort.

  ls_sort-fieldname = '<SORT_FIELD_1>'.
  ls_sort-up = 'X'.
  APPEND ls_sort TO gt_sort.

  CLEAR ls_sort.
  ls_sort-fieldname = '<SORT_FIELD_2>'.
  ls_sort-down = 'X'.
  APPEND ls_sort TO gt_sort.`,
  exclude: `*  APPEND cl_gui_alv_grid=>mc_fc_filter TO gt_uifunc. " mc_fc_filter 기능 삭제
*  APPEND cl_gui_alv_grid=>mc_fc_detail TO gt_uifunc.
*  APPEND cl_gui_alv_grid=>mc_fc_sum TO gt_uifunc.
*  APPEND cl_gui_alv_grid=>mc_fc_find TO gt_uifunc.
  APPEND cl_gui_alv_grid=>mc_fc_excl_all TO gt_uifunc.`
});
