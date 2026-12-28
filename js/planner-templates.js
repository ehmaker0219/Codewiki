// The original lesson code stays intact. Planner and Foundation can render
// and copy the same replaceable slots while keeping examples out of the clipboard.
window.CodeWikiPlannerTemplates = (() => {
  const slots = {
    SBOOK: 'DB_TABLE', SCUSTOM: 'DB_TABLE', SFLIGHT: 'DB_TABLE', SPFLI: 'SOURCE_TABLE',
    SCARR: 'LOOKUP_TABLE', SAIRPORT: 'F4_TABLE', SAPLANE: 'REFERENCE_TABLE',
    SDYN_CONN: 'SCREEN_STRUCTURE', BC400_S_FLIGHT: 'DDIC_TYPE', BC400_T_FLIGHTS: 'TABLE_TYPE',
    CARRID: 'FIELD_1', CONNID: 'FIELD_2', FLDATE: 'FIELD_3', CARRNAME: 'LOOKUP_TEXT',
    S_CARR_ID: 'DATA_ELEMENT', S_CUSTTYPE: 'DOMAIN_NAME',
    CUSTOMID: 'KEY_FIELD', CUSTTYPE: 'CODE_FIELD', CUSTTYPE_TXT: 'TEXT_FIELD',
    BOOK_CNT: 'COUNT_FIELD', BOOKID: 'ITEM_FIELD', CANCELLED: 'FLAG_FIELD',
    AIRPFROM: 'F4_KEY', AIRPTO: 'DESTINATION_FIELD', CITYFROM: 'SOURCE_TEXT', CITYTO: 'DESTINATION_TEXT',
    SO_CAR: 'SO_FIELD_1', SO_CARR: 'SO_FIELD_1', SO_CON: 'SO_FIELD_2', SO_FDT: 'SO_FIELD_3',
    PA_CARR: 'PA_FIELD_1', PA_CONN: 'PA_FIELD_2', PA_CON: 'PA_FIELD_2',
    GV_CARRID: 'GV_FIELD_1', GV_CARR: 'GV_FIELD_1', GV_CONN: 'GV_FIELD_2', IV_CARRID: 'IV_FIELD_1',
    GV_CARRNAME: 'GV_TEXT', GV_CNUM: 'GV_KEY', SO_ID: 'SO_KEY',
    GR_CNUM: 'GR_RANGE', GS_CNUM: 'GS_RANGE', RT_CARR: 'RT_RANGE', RS_CARR: 'RS_RANGE',
    PA_CAN: 'PA_FILTER', RT_CANCEL: 'RT_FILTER', RS_CANCEL: 'RS_FILTER',
    GT_SPFLI: 'GT_SOURCE', GT_FLIGHTS: 'GT_RESULT', WA_SFLIGHT: 'WA_RESULT', GT_AIRPORT: 'GT_F4',
    GV_AA: 'GV_OPTION_1', GV_LH: 'GV_OPTION_2',
    CHECK_SFLIGHT: 'CHECK_ROW', CHECK_CARRID: 'CHECK_FIELD', SHOW_CARR: 'F4_FORM', SHOW_CARRIER: 'METHOD_NAME',
    F4_AIRPFROM: 'F4_MODULE', TS_CARR: 'TS_F4', GT_CARR: 'GT_F4',
    '고객 유형 설명': 'COLUMN_TEXT', '항공사 이름을 찾을 수 없습니다.': 'NOT_FOUND_MESSAGE',
    '항공사 코드를 확인하세요.': 'VALIDATION_MESSAGE'
  };
  const literals = { AA: 'DEFAULT_VALUE', LH: 'OTHER_VALUE', AIR: 'GROUP_ID', '0017': 'DEFAULT_2', '20260528': 'DEFAULT_3' };
  const detail = { SPFLI: 'SCREEN_STRUCTURE', CARRID: 'LOOKUP_KEY', CONNID: 'HOTSPOT_FIELD' };

  function template(id, raw) {
    const examples = {};
    const specific = {};
    if (/^detail-|^process-selected-rows/.test(id)) Object.assign(specific, detail);
    // ID and NAME can also be ABAP keywords or fields of SCREEN.
    if (/^(domain-|customer-options|range-where)/.test(id)) {
      specific.ID = 'KEY_FIELD';
      specific.NAME = 'NAME_FIELD';
    }
    if (id === 'pushbutton-group') specific.CON = 'GROUP_ID';
    const slot = (key, value) => {
      let name = key;
      for (let i = 2; examples[name] && examples[name] !== value; i++) name = key + '_' + i;
      examples[name] = value;
      return '<' + name + '>';
    };
    // Match whole identifiers only. Skip existing placeholders and ABAP
    // Field Symbols, including ones whose names look like flight fields.
    const tokens = /<[a-z_]\w*>|고객 유형 설명|항공사 이름을 찾을 수 없습니다\.|항공사 코드를 확인하세요\.|'(?:AA|LH|AIR|0017|20260528|X)'|\b[a-z_]\w*\b/gi;
    const code = raw.replace(tokens, (token, offset) => {
      if (token.startsWith('<')) return token;
      if (token.startsWith("'")) {
        const value = token.slice(1, -1);
        // CASE 'X' and checkbox defaults are fixed syntax in the radio recipe.
        if (value.toUpperCase() === 'X') {
          return /\b(?:cancelled|rs_cancel-low)\s*=\s*$/i.test(raw.slice(0, offset))
            ? "'" + slot('FLAG_VALUE', value) + "'" : token;
        }
        return "'" + slot(literals[value.toUpperCase()], value) + "'";
      }
      const value = token.toUpperCase();
      const key = specific[value] || slots[value];
      return key ? slot(key, value) : token;
    });
    return { code, examples };
  }

  return { template };
})();
