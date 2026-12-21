// Both the Foundation cards and the ALV walkthrough use these fragments.
// Keep ABAP * comments in column one even inside a FORM.
window.CodeWikiAlvTemplate = (() => {
  const comment = code => code.split('\n').map(line => '*' + line).join('\n');

  function events(defaults) {
    const fields = ['so_car', 'so_con', 'so_fdt'];
    const rows = fields.map((field, index) => {
      const end = index === fields.length - 1 ? '.' : ',';
      const options = defaults ? ` NO-EXTENSION NO INTERVALS${end} " DEFAULT '${defaults[index]}'` : end;
      return `  ${field} FOR gs_data-<FIELD_${index + 1}>${options}`;
    });
    if (!defaults) rows.push('* "입력칸을 하나만 보이려면 쉼표나 마침표 앞에 NO-EXTENSION NO INTERVALS를 넣으세요.');
    const prefix = defaults ? '' : '* ';
    return `SELECT-OPTIONS :
${rows.join('\n')}

${prefix}INITIALIZATION.

${prefix}AT SELECTION-SCREEN OUTPUT.

${prefix}AT SELECTION-SCREEN.

START-OF-SELECTION.`;
  }

  function light(high, low) {
    return `    IF gs_data-<VALUE_FIELD> >= ${high}.
      gs_data-light = '1'.
    ELSEIF gs_data-<VALUE_FIELD> >= ${low}.
      gs_data-light = '2'.
    ELSE.
      gs_data-light = '3'.
    ENDIF.`;
  }

  function rowColor(flag, color) {
    return `    IF gs_data-<FLAG_FIELD> = '${flag}'.
      gs_data-color = ${color}.
    ENDIF.`;
  }

  function cellColor(value, color, intensified, inverse) {
    return `    IF gs_data-<CELL_FIELD> = '${value}'.
      gs_itcol-fname = '<CELL_FIELD>'.
      gs_itcol-color-col = ${color}.
      gs_itcol-color-int = ${intensified}.
      gs_itcol-color-inv = ${inverse}.
      APPEND gs_itcol TO gs_data-itab_col.
    ENDIF.`;
  }

  function merge(structure, field, text, optionalEdit = false) {
    const edit = code => optionalEdit ? comment(code) : code;
    return `${edit('  DATA ls_fcat TYPE lvc_s_fcat.')}
  CLEAR gt_fcat.

  CALL FUNCTION 'LVC_FIELDCATALOG_MERGE'
    EXPORTING
      i_structure_name       = '${structure}'
    CHANGING
      ct_fieldcat            = gt_fcat
    EXCEPTIONS
      inconsistent_interface = 1
      program_error          = 2
      OTHERS                 = 3.
  IF sy-subrc <> 0 OR gt_fcat IS INITIAL.
    MESSAGE 'Field Catalog 생성 실패' TYPE 'S' DISPLAY LIKE 'E'.
    LEAVE TO SCREEN 0.
  ENDIF.

${edit(`  READ TABLE gt_fcat INTO ls_fcat WITH KEY fieldname = '${field}'.
  IF sy-subrc = 0.
    ls_fcat-coltext = '${text}'.
    MODIFY gt_fcat FROM ls_fcat INDEX sy-tabix TRANSPORTING coltext.
  ENDIF.`)}`;
  }

  function hotspotImplementation(field, action) {
    return `CLASS lcl_grid_events IMPLEMENTATION.
  METHOD on_hotspot.
    DATA ls_data LIKE LINE OF gt_data.
    CHECK e_column_id-fieldname = '${field}' AND es_row_no-row_id > 0.
    READ TABLE gt_data INTO ls_data INDEX es_row_no-row_id.
${action}
  ENDMETHOD.
ENDCLASS.`;
  }

  return Object.freeze({
    foundation: Object.freeze({
      events: events(),
      merge: merge('<DDIC_TYPE>', '<FIELD>', '<COLUMN_TEXT>', true),
      hotspotImplementation: hotspotImplementation('<FIELD>', `    CHECK sy-subrc = 0.
*    "클릭한 행의 LS_DATA로 처리할 내용을 여기에 작성하세요.`),
      displayLoop: comment(`  LOOP AT gt_data INTO gs_data.
${light('<HIGH_LIMIT>', '<LOW_LIMIT>')}

${rowColor('<FLAG_VALUE>', "'<ROW_COLOR>'")}

${cellColor('<CELL_VALUE>', '<COLOR>', '<INTENSIFIED>', '<INVERSE>')}
    MODIFY gt_data FROM gs_data.
  ENDLOOP.`)
    }),
    includes: `INCLUDE : zbc405_process_top,
          zbc405_process_o01,
          zbc405_process_i01,
          zbc405_process_f01,
          zbc405_process_e01.`,
    events: events(['AA', '0017', '20260528']),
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
  gt_uifunc  TYPE ui_functions. "바 펑션 조절용

DATA gt_fcat TYPE lvc_t_fcat.`,
    variant: `    gs_variant-report = sy-cprog.
*    gs_variant-variant = pa_vari.`,
    prepares: `*    PERFORM set_layout.
*    PERFORM set_sort.
*    PERFORM set_exclude_funtions.
*    PERFORM set_fieldcatalog.`,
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
    light: light(30, 10),
    rowColor: rowColor('X', "'C' && 701"),
    cellColor: cellColor('F', 'col_total', 1, 0),
    layout: `  gs_layout-grid_title = '<GRID_TITLE>'. "목록 제목
  gs_layout-zebra = 'X'.                 "한 줄씩 배경색 교차
  gs_layout-cwidth_opt = 'X'.            "모든 열 너비 자동 조절

*  gs_layout-no_toolbar = 'X'. "툴바 전체 숨기기
*  gs_layout-no_headers = 'X'. "열 제목 숨기기
*  gs_layout-no_hgridln = 'X'. "가로 구분선 숨기기
*  gs_layout-no_vgridln = 'X'. "세로 구분선 숨기기
*  gs_layout-totals_bef = 'X'. "합계와 소계를 상세 행 앞에 표시`,
    displayFields: `  gs_layout-excp_fname = 'LIGHT'.    "신호등 값이 있는 필드
  gs_layout-excp_led = 'X'.          "신호등을 LED로 표시
  gs_layout-info_fname = 'COLOR'.    "행 전체 색상
  gs_layout-ctab_fname = 'ITAB_COL'. "개별 Cell 색상`,
    sort: `  DATA ls_sort TYPE lvc_s_sort.

  CLEAR gt_sort.
  ls_sort-fieldname = '<SORT_FIELD_1>'.
  ls_sort-up = 'X'.   "오름차순
*  ls_sort-spos = 1.     "첫 번째 정렬 기준
*  ls_sort-subtot = 'X'. "이 값이 바뀔 때 소계 표시
  APPEND ls_sort TO gt_sort.

  CLEAR ls_sort.
  ls_sort-fieldname = '<SORT_FIELD_2>'.
  ls_sort-down = 'X'. "내림차순
*  ls_sort-spos = 2.     "두 번째 정렬 기준
*  ls_sort-subtot = 'X'. "두 번째 기준으로도 소계 표시
  APPEND ls_sort TO gt_sort.`,
    exclude: `  CLEAR gt_uifunc.
*  APPEND cl_gui_alv_grid=>mc_fc_filter TO gt_uifunc.   "필터 설정
*  APPEND cl_gui_alv_grid=>mc_fc_detail TO gt_uifunc.   "상세 보기
*  APPEND cl_gui_alv_grid=>mc_fc_sum TO gt_uifunc.      "합계
*  APPEND cl_gui_alv_grid=>mc_fc_find TO gt_uifunc.     "찾기
*  APPEND cl_gui_alv_grid=>mc_fc_excl_all TO gt_uifunc. "표준 기능 전체 제외`,
    bookingFields: `         name      TYPE scustom-name,
         telno     TYPE scustom-telephone,
         canc_icon TYPE icon_d,`,
    bookingData: `  TYPES: BEGIN OF ts_customer,
           id        TYPE scustom-id,
           name      TYPE scustom-name,
           telephone TYPE scustom-telephone,
         END OF ts_customer.
    DATA: lt_customer TYPE HASHED TABLE OF ts_customer WITH UNIQUE KEY id,
        ls_customer TYPE ts_customer.

  IF gt_data IS NOT INITIAL.
    SELECT id name telephone
      FROM scustom
      INTO TABLE lt_customer
      FOR ALL ENTRIES IN gt_data
      WHERE id = gt_data-customid.
  ENDIF.

  LOOP AT gt_data INTO gs_data.
    CLEAR: gs_data-name, gs_data-telno, gs_data-canc_icon.
    READ TABLE lt_customer INTO ls_customer
      WITH TABLE KEY id = gs_data-customid.
    IF sy-subrc = 0.
      gs_data-name = ls_customer-name.
      gs_data-telno = ls_customer-telephone.
    ENDIF.
    IF gs_data-cancelled = 'X'.
      gs_data-canc_icon = '@0W@'. "ICON_CANCEL
    ENDIF.
    MODIFY gt_data FROM gs_data TRANSPORTING name telno canc_icon.
  ENDLOOP.`,
    bookingCatalog: `  DATA ls_fcat TYPE lvc_s_fcat.
  CLEAR gt_fcat.

  CLEAR ls_fcat.
  ls_fcat-fieldname = 'NAME'.
  ls_fcat-ref_table = 'SCUSTOM'.
  ls_fcat-hotspot   = 'X'.
  ls_fcat-col_pos   = 7.
  APPEND ls_fcat TO gt_fcat.

  CLEAR ls_fcat.
  ls_fcat-fieldname = 'TELNO'.
  ls_fcat-ref_table = 'SCUSTOM'.
  ls_fcat-ref_field = 'TELEPHONE'. "출력 필드와 DDIC 필드 이름이 다름
  ls_fcat-col_pos   = 8.
  APPEND ls_fcat TO gt_fcat.

  CLEAR ls_fcat.
  ls_fcat-fieldname = 'CANC_ICON'.
  ls_fcat-icon      = 'X'. "GT_DATA에 아이콘 코드가 필요함
  ls_fcat-coltext   = 'CANCELLED'.
  ls_fcat-col_pos   = 15.
  APPEND ls_fcat TO gt_fcat.

  CLEAR ls_fcat.
  ls_fcat-fieldname = 'CANCELLED'.
  ls_fcat-no_out    = 'X'. "처음 표시할 때만 숨김
  APPEND ls_fcat TO gt_fcat.

  CLEAR ls_fcat.
  ls_fcat-fieldname = 'LIGHT'.
  ls_fcat-coltext   = 'Status'.
  APPEND ls_fcat TO gt_fcat.`,
    merge: merge('BC400_S_FLIGHT', 'CARRID', 'Airline'),
    hotspotDefinition: `CLASS lcl_grid_events DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS on_hotspot
      FOR EVENT hotspot_click OF cl_gui_alv_grid
      IMPORTING e_column_id es_row_no.
ENDCLASS.`,
    hotspotImplementation: hotspotImplementation('NAME', `    IF sy-subrc = 0.
      MESSAGE ls_data-name TYPE 'S'.
    ENDIF.`),
    hotspotRegistration: 'SET HANDLER lcl_grid_events=>on_hotspot FOR go_alv_grid.'
  });
})();
