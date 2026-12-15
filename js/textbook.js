/* Textbook contents transcribed from the supplied BC400 (3 pages), BC430 (2 pages), BC410 (2 pages), and BC405 (3 pages) contents pages. */
(() => {
  const docs = window.WIKI_DOCS;

  const bc400Units = [
    [1, 1, 'unit-01', 'ABAP 프로그램의 흐름', 'Flow of an ABAP Program', [
      [3, 'Lesson: Describing the Processing of ABAP Programs', ['unit-01'], '완료']
    ]],
    [2, 19, 'unit-02', 'ABAP Workbench', 'ABAP Workbench', [
      [21, 'Lesson: Introducing the ABAP Workbench', ['unit-02', 'sap-tcode-reference'], '완료'],
      [30, 'Lesson: Organizing ABAP Development Projects', ['unit-02'], '완료'],
      [37, 'Exercise 1: Create a Package', ['unit-02'], '실습 정리'],
      [40, 'Lesson: Developing ABAP Programs', ['unit-02', 'abap-error-guide'], '완료'],
      [51, 'Exercise 2: Develop a Simple ABAP Program', ['unit-02'], '실습 정리'],
      [55, 'Lesson: Finalizing ABAP Development Projects', ['unit-02'], '완료'],
      [59, 'Exercise 3: Create a Transaction', ['unit-02'], '실습 정리']
    ]],
    [3, 73, 'unit-03', 'ABAP 기본 언어 요소', 'Basic ABAP Language Elements', [
      [75, 'Lesson: Defining Elementary Data Objects', ['unit-03'], '완료'],
      [87, 'Lesson: Using Basic ABAP Statements', ['unit-03', 'abap-useful-syntax'], '완료'],
      [97, 'Exercise 4: Use Basic ABAP Statements', ['unit-03'], '실습 정리'],
      [104, 'Lesson: Analyzing Programs with the ABAP Debugger', ['unit-03', 'abap-error-guide'], '완료'],
      [113, 'Exercise 5: Debug Statements on Elementary Data Objects', ['unit-03'], '실습 정리']
    ]],
    [4, 125, 'unit-04', 'ABAP 모듈화 기법', 'Modularization Techniques in ABAP', [
      [127, 'Lesson: Explaining Modularization', ['unit-04'], '완료'],
      [134, 'Lesson: Defining and Calling Subroutines', ['unit-04'], '완료'],
      [149, 'Exercise 6: Implement Subroutines', ['unit-04'], '실습 정리'],
      [155, 'Lesson: Calling Function Modules', ['unit-04', 'exam-2026-12-01', 'exam-2026-11-30-2'], '완료'],
      [165, 'Exercise 7: Call a Function Module', ['unit-04'], '실습 정리'],
      [172, 'Lesson: Creating Function Modules', ['unit-04'], '완료'],
      [175, 'Exercise 8: Create a Function Group', ['unit-04'], '실습 정리'],
      [179, 'Exercise 9: Create a Function Module', ['unit-04'], '실습 정리'],
      [187, 'Lesson: Describing Business Application Programming Interfaces (BAPIs)', ['unit-04'], '완료'],
      [193, 'Lesson: Calling Methods of Global Classes', ['unit-04'], '완료'],
      [205, 'Exercise 10: Use a Global Static Method', ['unit-04'], '실습 정리'],
      [212, 'Lesson: Creating Global Classes and Static Methods', ['unit-04'], '완료'],
      [217, 'Exercise 11: Create a Simple Global Class', ['unit-04'], '실습 정리'],
      [219, 'Exercise 12: Create a Simple Static Method', ['unit-04'], '실습 정리'],
      [225, 'Lesson: Using Local Classes', ['unit-04'], '완료']
    ]],
    [5, 239, 'unit-05', '복합 데이터 객체', 'Complex Data Objects', [
      [240, 'Lesson: Using Structured Data Objects', ['unit-05', 'abap-thinking-flow', 'exam-2026-11-30-2'], '완료'],
      [247, 'Exercise 13: Use Structured Data Objects', ['unit-05'], '실습 정리'],
      [253, 'Lesson: Using Internal Tables', ['unit-05', 'abap-thinking-flow', 'exam-2026-12-01', 'exam-2026-11-30-2'], '완료'],
      [273, 'Exercise 14: Use Internal Tables', ['unit-05'], '실습 정리']
    ]],
    [6, 283, 'unit-06', '데이터 모델링과 데이터 조회', 'Data Modeling and Data Retrieval', [
      [285, 'Lesson: Explaining Data Models', ['unit-06', 'bc430-01'], '완료'],
      [295, 'Exercise 15: Analyze Transparent Tables in the Data Dictionary', ['unit-06', 'bc430-03'], '실습 정리'],
      [301, 'Lesson: Retrieving Single Database Records', ['unit-06', 'abap-sql-guide'], '완료'],
      [309, 'Exercise 16: Implement Single Record Access', ['unit-06'], '실습 정리'],
      [315, 'Lesson: Retrieving Multiple Database Records', ['unit-06', 'abap-sql-guide', 'exam-2026-12-01', 'exam-2026-11-30-2'], '완료'],
      [317, 'Exercise 17: Implement a SELECT Loop', ['unit-06'], '실습 정리'],
      [325, 'Exercise 18: Implement an Array Fetch (Optional Exercise)', ['unit-06'], '실습 정리'],
      [331, 'Lesson: Describing Other Aspects of Database Access', ['unit-06', 'abap-sql-guide'], '완료']
    ]],
    [7, 363, 'unit-07', 'Classic ABAP Reports', 'Classic ABAP Reports', [
      [365, 'Lesson: Implementing ABAP Lists', ['unit-07'], '완료'],
      [370, 'Lesson: Implementing Selection Screens', ['unit-07', 'abap-thinking-flow', 'exam-2026-12-01', 'exam-2026-11-30-2'], '완료'],
      [379, 'Exercise 20: Create a Selection Screen and a Classic ABAP List', ['unit-07'], '실습 정리'],
      [386, 'Lesson: Implementing Events of ABAP Reports', ['unit-07', 'abap-thinking-flow', 'exam-2026-12-01', 'exam-2026-11-30-2'], '완료'],
      [395, 'Exercise 21: Implement Events of ABAP Reports', ['unit-07', 'abap-thinking-flow'], '실습 정리']
    ]],
    [13, 569, 'unit-13', 'SAP 표준 소프트웨어 조정', 'SAP Standard Software Adjustments', [
      [571, 'Lesson: Adjusting the SAP Standard Software', ['unit-13', 'bc430-07'], '완료']
    ]]
  ];

  const bc430Units = [
    [1, 1, 'bc430-01', 'ABAP Dictionary 개요', 'Introduction to the ABAP Dictionary', [
      [3, 'Lesson: Describing the ABAP Dictionary', ['bc430-01'], '완료']
    ]],
    [2, 11, 'bc430-02', 'ABAP Dictionary 데이터 타입', 'Data Types in the ABAP Dictionary', [
      [12, 'Lesson: Creating Domains and Data Elements', ['bc430-02', 'exam-2026-12-01'], '완료'],
      [19, 'Exercise 1: Create Elementary Data Types', ['bc430-02'], '실습 정리'],
      [25, 'Lesson: Creating Flat Structures', ['bc430-02', 'abap-thinking-flow'], '완료'],
      [29, 'Exercise 2: Create Simple and Nested Structures', ['bc430-02'], '실습 정리'],
      [34, 'Lesson: Creating Table Types and Deep Structures', ['bc430-02'], '완료'],
      [37, 'Exercise 3: Create Table Types', ['bc430-02'], '실습 정리'],
      [41, 'Exercise 4: Create Deep Structures', ['bc430-02'], '실습 정리'],
      [47, 'Lesson: Creating Type Groups', ['bc430-02'], '완료']
    ]],
    [3, 55, 'bc430-03', '데이터베이스 테이블', 'Database Tables', [
      [56, 'Lesson: Creating Transparent Tables', ['bc430-03'], '완료'],
      [69, 'Exercise 5: Create Tables in the ABAP Dictionary', ['bc430-03'], '실습 정리'],
      [79, 'Lesson: Defining Cluster Tables and Pooled Tables', ['bc430-03'], '준비 중']
    ]],
    [4, 91, 'bc430-04', '테이블 접근 성능', 'Performance During Table Access', [
      [92, 'Lesson: Creating Database Table Indexes', ['bc430-04'], '완료'],
      [97, 'Exercise 6: Create Table Indexes', ['bc430-04'], '실습 정리'],
      [101, 'Lesson: Setting Up Table Buffering', ['bc430-04'], '완료'],
      [115, 'Exercise 7: Set Up Table Buffering', ['bc430-04'], '실습 정리']
    ]],
    [5, 125, 'bc430-05', '입력 검사 (Input Checks)', 'Input Checks', [
      [126, 'Lesson: Creating Fixed Values', ['bc430-05', 'exam-2026-12-01'], '완료'],
      [129, 'Exercise 8: Create Fixed Values', ['bc430-05'], '실습 정리'],
      [132, 'Lesson: Defining Foreign Keys to Perform Input Checks', ['bc430-05'], '완료'],
      [141, 'Exercise 9: Perform Input Checks to Ensure Data Consistency', ['bc430-05'], '실습 정리'],
      [152, 'Lesson: Creating Text Tables', ['bc430-05'], '완료'],
      [155, 'Exercise 10: Create a Text Table', ['bc430-05'], '실습 정리']
    ]],
    [6, 167, 'bc430-06', 'Dictionary 객체 종속성', 'Dictionary Object Dependencies', [
      [168, 'Lesson: Differentiating Between Active and Inactive Dictionary Objects', ['bc430-06'], '완료'],
      [173, 'Exercise 11: Differentiate Between Active and Inactive Dictionary Objects', ['bc430-06'], '준비 중'],
      [177, 'Lesson: Identifying Dependencies with ABAP Dictionary Objects', ['bc430-06'], '완료'],
      [181, 'Exercise 12: Identify Dependencies with ABAP Dictionary Objects', ['bc430-06'], '실습 정리']
    ]],
    [7, 189, 'bc430-07', '테이블 변경과 확장', 'Table Changes', [
      [190, 'Lesson: Performing a Table Conversion', ['bc430-07', 'sap-tcode-reference'], '완료'],
      [199, 'Exercise 13: Perform a Table Conversion', ['bc430-07'], '실습 정리'],
      [204, 'Lesson: Enhancing Tables Using Append Structures', ['bc430-07'], '완료'],
      [211, 'Exercise 14: Add Enhancements to a Table Using an Append Structure', ['bc430-07'], '실습 정리']
    ]],
    [8, 219, 'bc430-08', 'View와 Maintenance View', 'Views and Maintenance Views', [
      [220, 'Lesson: Creating Database Views', ['bc430-08', 'exam-2026-12-01'], '완료'],
      [233, 'Exercise 15: Create a Database View', ['bc430-08'], '실습 정리'],
      [237, 'Lesson: Creating Maintenance Views', ['bc430-08', 'sap-tcode-reference', 'exam-2026-12-01'], '완료'],
      [245, 'Exercise 16: Create a Maintenance View', ['bc430-08'], '실습 정리'],
      [250, 'Lesson: Creating View Clusters', ['bc430-08'], '준비 중'],
      [253, 'Exercise 17: Create a View Cluster', ['bc430-08'], '준비 중']
    ]],
    [9, 265, 'bc430-09', 'Search Help', 'Search Helps', [
      [266, 'Lesson: Creating Search Helps', ['bc430-09', 'exam-2026-12-01'], '완료'],
      [281, 'Exercise 18: Create Search Helps', ['bc430-09'], '실습 정리'],
      [285, 'Lesson: Applying Advanced Search Help Techniques', ['bc430-09'], '진행 중'],
      [289, 'Exercise 19: Create Collective Search Helps', ['bc430-09'], '준비 중'],
      [293, 'Exercise 20: Create Append Search Helps', ['bc430-09'], '준비 중']
    ]]
  ];

  const bc410Units = [
    [1, 1, 'bc410-01', 'Screen Programming 입문', 'Introduction to Screen Programming', [
      [2, 'Lesson: Explaining the User Dialog Programming Model', ['bc410-01', 'screen-program-structure'], '완료'],
      [11, 'Exercise 1: Create a Dialog Program', ['bc410-01'], '실습 정리'],
      [15, 'Lesson: Introducing Screen Programming', ['bc410-01', 'screen-program-structure'], '완료'],
      [21, 'Lesson: Creating Screens and Screen Elements', ['bc410-01', 'screen-program-structure'], '완료'],
      [29, 'Exercise 2: Create a Screen', ['bc410-01'], '실습 정리'],
      [39, 'Lesson: Modifying Screens at Runtime', ['bc410-01', 'screen-program-structure'], '완료'],
      [45, 'Lesson: Designing Screen Sequence', ['bc410-01', 'screen-program-structure'], '완료'],
      [50, 'Lesson: Calling a Dialog Box Dynamically', ['bc410-01', 'screen-program-structure'], '완료'],
      [53, 'Exercise 3: Call a Dialog Box', ['bc410-01'], '실습 정리']
    ]],
    [2, 65, 'bc410-02', 'Program Interface', 'The Program Interface', [
      [67, 'Lesson: Explaining User Interfaces', ['bc410-02', 'sap-tcode-reference'], '완료'],
      [73, 'Lesson: Setting a GUI Title and a GUI Status', ['bc410-02', 'screen-program-structure'], '완료'],
      [83, 'Exercise 4: Create a GUI Status', ['bc410-02'], '실습 정리']
    ]],
    [3, 97, 'bc410-03', 'Simple Screen Elements', 'Simple Screen Elements', [
      [99, 'Lesson: Creating Screen Elements for Output', ['bc410-03'], '완료'],
      [107, 'Lesson: Creating Input/Output Fields', ['bc410-03'], '준비 중'],
      [111, 'Lesson: Defining Checkboxes and Radio Button Groups', ['bc410-03', 'abap-error-guide'], '완료'],
      [117, 'Exercise 5: Create a Radio Button Group', ['bc410-03'], '실습 정리'],
      [123, 'Lesson: Creating Pushbuttons', ['bc410-03', 'bc410-01'], '준비 중']
    ]],
    [4, 133, 'bc410-04', 'Screen Error Handling', 'Screen Error Handling', [
      [135, 'Lesson: Handling Errors Using Dialog Messages and Field Input Checks', ['bc410-04', 'abap-error-guide'], '완료'],
      [146, 'Lesson: Handling Errors Using Navigation and Input Help', ['bc410-04', 'bc430-09'], '완료'],
      [151, 'Exercise 6: Check Input Values', ['bc410-04'], '실습 정리']
    ]],
    [5, 165, 'bc410-05', 'Subscreens', 'Subscreens', [
      [166, 'Lesson: Creating Subscreens', ['bc410-05', 'screen-program-structure'], '완료'],
      [177, 'Exercise 7: Embed Subscreens', ['bc410-05'], '실습 정리']
    ]],
    [6, 191, 'bc410-06', 'Tabstrip Controls', 'Tabstrip Controls', [
      [193, 'Lesson: Creating Tabstrip Controls', ['bc410-06', 'bc410-05'], '완료'],
      [199, 'Lesson: Programming Tabstrip Controls', ['bc410-06', 'screen-program-structure'], '완료'],
      [205, 'Exercise 8: Create Tabstrip Controls', ['bc410-06'], '실습 정리']
    ]],
    [7, 219, 'bc410-07', 'Table Controls', 'Table Controls', [
      [221, 'Lesson: Creating Table Controls', ['bc410-07'], '준비 중'],
      [230, 'Lesson: Modifying Table Controls at Runtime', ['bc410-07'], '준비 중'],
      [241, 'Exercise 9: Create and Fill a Table Control', ['bc410-07'], '준비 중'],
      [253, 'Lesson: Changing Table Controls at Runtime', ['bc410-07'], '준비 중'],
      [261, 'Exercise 10: Change the Attributes of a Table Control', ['bc410-07'], '준비 중']
    ]],
    [8, 283, 'bc410-08', 'Context Menus', 'Context Menus', [
      [284, 'Lesson: Implementing Context Menus', ['bc410-08'], '준비 중'],
      [291, 'Exercise 11: Create a Context Menu', ['bc410-08'], '준비 중']
    ]],
    [9, 307, 'bc410-09', 'Splitter Control', 'Splitter Control', [
      [308, 'Lesson: Implementing Splitter Control', ['bc410-09'], '준비 중'],
      [315, 'Exercise 12: Create a Splitter Control', ['bc410-09'], '준비 중']
    ]]
  ];

  const bc405Units = [
    [1, 1, 'bc405-01', 'ABAP Reports 입문', 'Introduction to ABAP Reports', [
      [3, 'Lesson: Using Standard Reports', ['bc405-01', 'unit-07'], '준비 중'],
      [8, 'Lesson: Implementing a Simple List', ['bc405-01', 'unit-07'], '준비 중'],
      [13, 'Exercise 1: Create Executable Programs with Includes', ['bc405-01'], '준비 중'],
      [19, 'Exercise 2: Generate a List Using the WRITE Statement', ['bc405-01'], '준비 중']
    ]],
    [2, 27, 'bc405-02', 'Selection Screens', 'Selection Screens', [
      [29, 'Lesson: Implementing a Selection Screen', ['bc405-02', 'unit-07'], '준비 중'],
      [41, 'Exercise 3: Implement a Selection Screen', ['bc405-02'], '준비 중'],
      [47, 'Lesson: Implementing Multiple Selection Screens', ['bc405-02'], '준비 중'],
      [53, 'Exercise 4: Define Tabstrips on a Selection Screen', ['bc405-02', 'bc410-06'], '준비 중'],
      [59, 'Lesson: Implementing Input Checks and Creating Variants', ['bc405-02', 'unit-07'], '준비 중'],
      [65, 'Exercise 5: Implement Input Checks and Create Variants', ['bc405-02'], '준비 중'],
      [69, 'Lesson: Modifying the Selection Screen at Runtime', ['bc405-02'], '준비 중'],
      [73, 'Exercise 6: Change a Selection Screen at Runtime', ['bc405-02'], '준비 중']
    ]],
    [3, 85, 'bc405-03', 'SAP List Viewer (ALV) 생성', 'SAP List Viewer (ALV) Creation', [
      [87, 'Lesson: Using ALV Functionality', ['bc405-03'], '준비 중'],
      [94, 'Lesson: Preparing the Container Screen for an ALV Grid Control', ['bc405-03', 'bc410-01'], '준비 중'],
      [107, 'Exercise 7: Prepare the Container Screen for the ALV Grid Control', ['bc405-03'], '준비 중'],
      [115, 'Lesson: Displaying Data using an ALV Grid', ['bc405-03'], '준비 중'],
      [133, 'Exercise 8: Display Data in the ALV Grid Control', ['bc405-03'], '준비 중']
    ]],
    [4, 143, 'bc405-04', 'ALV Design', 'ALV Design', [
      [144, 'Lesson: Programming Layout Variant Functionality in the ALV Grid', ['bc405-04'], '준비 중'],
      [147, 'Exercise 9: Provide Layout Variants in an ALV Grid', ['bc405-04'], '준비 중'],
      [153, 'Lesson: Changing the Layout of the ALV Grid', ['bc405-04'], '준비 중'],
      [158, 'Lesson: Adapting the Appearance of the ALV Grid', ['bc405-04'], '준비 중'],
      [165, 'Exercise 10: Control the Layout of an ALV Grid', ['bc405-04'], '준비 중'],
      [173, 'Lesson: Adapting the ALV Grid Control using the Field Catalog', ['bc405-04'], '준비 중'],
      [187, 'Exercise 11: Change the Properties of Columns Using the Field Catalog', ['bc405-04'], '준비 중']
    ]],
    [5, 199, 'bc405-05', 'ALV Events and Methods', 'ALV Events and Methods', [
      [200, 'Lesson: Handling Events of the ALV Grid Control', ['bc405-05'], '준비 중'],
      [211, 'Exercise 12: Handle the Double-Click Event in the ALV Grid', ['bc405-05'], '준비 중'],
      [216, 'Lesson: Handling Additional Events of the ALV Grid', ['bc405-05'], '준비 중'],
      [225, 'Exercise 13: Output Page Headers in Print Lists', ['bc405-05'], '준비 중'],
      [231, 'Lesson: Calling Additional Methods of the ALV Grid', ['bc405-05'], '준비 중'],
      [235, 'Exercise 14: Add Custom Functions to the ALV Toolbar', ['bc405-05'], '준비 중'],
      [243, 'Lesson: Implementing Context Menus for the ALV Grid', ['bc405-05', 'bc410-08'], '준비 중'],
      [251, 'Exercise 15: Implement a Context Menu for the ALV Grid Control', ['bc405-05'], '준비 중']
    ]],
    [6, 265, 'bc405-06', 'Logical Databases 데이터 조회', 'Data Retrieval With Logical Databases', [
      [267, 'Lesson: Explaining the Functionality of Logical Databases', ['bc405-06'], '준비 중'],
      [271, 'Lesson: Retrieving Data using Logical Databases', ['bc405-06'], '준비 중'],
      [281, 'Exercise 16: Implement a List Whose Data Is Read From a Logical Database', ['bc405-06'], '준비 중'],
      [287, 'Lesson: Using Advanced Functionality of Logical Databases', ['bc405-06'], '준비 중'],
      [291, 'Exercise 17: Use GET LATE events and add to the Selection Screen of a Logical Database', ['bc405-06'], '준비 중']
    ]],
    [7, 301, 'bc405-07', 'Non-LDB 데이터 조회 (JOIN · 집계)', 'Data Retrieval without Logical Databases', [
      [302, 'Lesson: Reading Data from Multiple Database Tables', ['bc405-07', 'unit-06', 'abap-sql-guide'], '준비 중'],
      [311, 'Exercise 18: Use an Inner Join for Data Retrieval', ['bc405-07'], '준비 중'],
      [316, 'Lesson: Implementing Aggregate Functions and Grouping in a SELECT Statement', ['bc405-07', 'abap-sql-guide'], '준비 중'],
      [321, 'Exercise 19: Implement Aggregations and GROUP BY in a SELECT Statement', ['bc405-07'], '준비 중'],
      [325, 'Lesson: Implementing HAVING and ORDER BY Clauses in SELECT Statements', ['bc405-07', 'abap-sql-guide'], '준비 중'],
      [327, 'Exercise 20: Implement GROUP BY, HAVING, and ORDER BY in a SELECT Statement', ['bc405-07'], '준비 중']
    ]],
    [8, 339, 'bc405-08', 'ABAP Report에서 타 Program 호출', 'The Call of Other Programs from ABAP Reports', [
      [340, 'Lesson: Calling Programs and Passing Data', ['bc405-08'], '준비 중'],
      [359, 'Exercise 21: Call other programs from an ABAP Report', ['bc405-08'], '준비 중']
    ]],
    [9, 371, 'bc405-09', 'Background Processing', 'Background Processing', [
      [372, 'Lesson: Performing Background Processing', ['bc405-09', 'unit-01'], '준비 중'],
      [375, 'Exercise 22: Perform Background Processing', ['bc405-09'], '준비 중']
    ]],
    [10, 383, 'bc405-10', 'ALV Object Model', 'ALV Object Model', [
      [384, 'Lesson: Displaying Data with the ALV Object Model', ['bc405-10', 'abap-thinking-flow'], '준비 중'],
      [391, 'Exercise 23: Create a Full Screen ALV using the ALV Object Model', ['bc405-10'], '준비 중'],
      [395, 'Lesson: Adapting the ALV Object Model Output', ['bc405-10'], '준비 중'],
      [397, 'Exercise 24: Create a Classic List ALV using the ALV Object Model', ['bc405-10'], '준비 중'],
      [401, 'Lesson: Adapting the Properties of an ALV', ['bc405-10'], '준비 중'],
      [407, 'Exercise 25: Adapt Properties of an ALV created using the ALV Object Model', ['bc405-10'], '준비 중']
    ]]
  ];

  // Attach textbook references onto each target document.
  const attachParts = (course, list) => {
    for (const [number, , , , enTitle, entries] of list) {
      const targets = new Set(entries.flatMap(([, , ids = []]) => ids));
      for (const id of targets) {
        if (!docs[id]) continue;
        (docs[id].textbookParts ||= []).push({
          course, unit: number, title: `${course} · ${enTitle}`,
          entries: entries.filter(([, , ids = []]) => ids.includes(id))
            .map(([page, entryTitle, , status]) => ({ page, title: entryTitle, status }))
        });
      }
    }
  };
  attachParts('BC400', bc400Units);
  attachParts('BC430', bc430Units);
  attachParts('BC410', bc410Units);
  attachParts('BC405', bc405Units);

  // Refresh reference documents' related links now that BC400, BC430, BC410 & BC405 Units exist.
  for (const refId of ['abap-useful-syntax', 'sap-gui-shortcuts', 'sap-tcode-reference']) {
    const rel = docs[refId]?.sections?.find(s => s.title === '관련 문서');
    if (!rel) continue;
    rel.blocks[0].paragraphs = rel.blocks[0].paragraphs.map(p =>
      p.replace(/\[\[((?:unit|bc430|bc410|bc405)-\d+)\|([^\]]+)\]\]/g, (_, id, label) => `[[${id}|${docs[id]?.title || label}]]`)
    );
  }

  const unitStatus = entries => {
    const ready = entries.filter(([, , , status]) => status !== '준비 중').length;
    if (ready === 0) return '준비 중';
    if (ready === entries.length) return '필기 정리 · 예제';
    return `진행 중 (${ready}/${entries.length})`;
  };

  const buildSummaryRows = list => list.map(([number, page, unitId, koTitle, enTitle, entries]) => {
    const lessonCount = entries.filter(([, t]) => t.startsWith('Lesson:')).length;
    const exNums = entries.map(([, t]) => t.match(/^Exercise (\d+):/)?.[1]).filter(Boolean);
    const exText = exNums.length ? ` · Ex ${exNums[0]}${exNums.length > 1 ? `–${exNums[exNums.length - 1]}` : ''}` : '';
    return [
      `Unit ${number}`,
      `p. ${page}`,
      `[[${unitId}|${koTitle}]]<br><small><span data-no-autolink>${enTitle}</span></small>`,
      `Lesson ${lessonCount}개${exText}`,
      unitStatus(entries)
    ];
  });

  const courseOverviewRange = {
    BC400: 'Unit 1–7 · 13',
    BC430: 'Unit 1–9 · Ex 1–20',
    BC410: 'Unit 1–9 · Ex 1–12',
    BC405: 'Unit 1–10 · Ex 1–25'
  };

  const buildUnitSections = (tabId, course, list) => [
    {
      tab: tabId,
      badge: course,
      title: `${course} 한눈에 보기 (${courseOverviewRange[course] || ''})`,
      blocks: [
        { type: 'table', headers: ['Unit', '교재 p.', '단원명 (한글 · 영문 원제)', 'Lesson · Exercise', '상태'], rows: buildSummaryRows(list) }
      ]
    },
    ...list.map(([number, page, unitId, koTitle, enTitle, entries]) => ({
      tab: tabId,
      badge: `${course} U${number}`,
      page: `p. ${page}`,
      title: `${course} Unit ${number} · ${koTitle} (${enTitle})`,
      blocks: [
        { type: 'text', paragraphs: [`**${course} 교재 p. ${page}** · [[${unitId}|${course} Unit ${number} 문서 바로 열기]]`] },
        {
          type: 'table',
          headers: ['페이지', 'Lesson · Exercise', '상태', '연결 문서'],
          rows: entries.map(([entryPage, entryTitle, targets = [], status = '준비 중']) => [
            String(entryPage),
            `<span data-no-autolink>${entryTitle}</span>`,
            status,
            targets.filter(id => docs[id]).map(id => `[[${id}|${docs[id].unitMeta ? docs[id].unitMeta.koTitle : docs[id].title}]]`).join(' · ') || '—'
          ])
        }
      ]
    }))
  ];

  docs['abap-textbook'] = {
    id: 'abap-textbook', track: 'abap', categoryId: '', stepNum: '',
    title: '교재 목차', subtitle: 'BC400 (Unit 1–7 · 13) / BC430 (Unit 1–9 · Ex 1–20) / BC410 (Unit 1–9 · Ex 1–12) / BC405 (Unit 1–10 · Ex 1–25)',
    aliases: ['교재 목차', 'BC400 교재 목차', 'BC430 교재 목차', 'BC410 교재 목차', 'BC405 교재 목차', '학습 로드맵', '전체 학습 목차'], tcodes: [],
    specs: { 'BC400': 'Course Overview p. ix · Unit 1–7 · 13', 'BC430': 'Course Overview p. vii · Unit 1–9', 'BC410': 'Course Overview p. vii · Unit 1–9', 'BC405': 'Course Overview p. ix · Unit 1–10', '반영 범위': '2026-11-11 ~ 12-14' },
    defaultTab: 'bc400',
    hideAllTab: true,
    tabsAboveToc: true,
    filterTocByTab: true,
    hideSectionNumbers: true,
    sectionTabs: [
      { id: 'bc400', kind: 'lesson', badge: 'BC400', hideCount: true, label: 'ABAP 기초 (Unit 1–7 · 13)', desc: 'BC400 ABAP Workbench Foundations (Course Overview p. ix · Unit 1–7 · 13) 수업 반영 목차입니다.' },
      { id: 'bc430', kind: 'exercise', badge: 'BC430', hideCount: true, label: 'ABAP Dictionary (Unit 1–9)', desc: 'BC430 ABAP Dictionary (Course Overview p. vii · Unit 1–9 · Exercise 1–20) 전체 목차입니다.' },
      { id: 'bc410', kind: 'lesson', badge: 'BC410', hideCount: true, label: 'Screen Programming (Unit 1–9)', desc: 'BC410 Programming User Dialogs with Classical Screens (Course Overview p. vii · Unit 1–9 · Exercise 1–12) 전체 목차입니다.' },
      { id: 'bc405', kind: 'exercise', badge: 'BC405', hideCount: true, label: 'ABAP Reports · ALV (Unit 1–10)', desc: 'BC405 Programming ABAP Reports (Course Overview p. ix · Unit 1–10 · Exercise 1–25) 전체 목차입니다.' }
    ],
    summary: '아래 탭에서 **BC400 (ABAP 기초 · Unit 1–7 · 13)**, **BC430 (ABAP Dictionary · Unit 1–9)**, **BC410 (Screen Programming · Unit 1–9)**, **BC405 (ABAP Reports · ALV · Unit 1–10)** 교재를 전환해 단원별 Lesson · Exercise와 페이지 번호를 확인할 수 있습니다.',
    sections: [
      ...buildUnitSections('bc400', 'BC400', bc400Units),
      ...buildUnitSections('bc430', 'BC430', bc430Units),
      ...buildUnitSections('bc410', 'BC410', bc410Units),
      ...buildUnitSections('bc405', 'BC405', bc405Units)
    ]
  };

  // Populate the home page (welcome-abap) with BC400, BC430, BC410, and BC405 overview tables.
  if (docs['welcome-abap']?.sections?.[0]) {
    docs['welcome-abap'].sections[0].blocks = [
      { type: 'text', paragraphs: [
        '[[abap-textbook|교재 목차 (BC400 · BC430 · BC410 · BC405)]]에서 BC400·BC430·BC410·BC405 탭을 전환해 전체 Lesson · Exercise와 페이지 번호를 한눈에 볼 수 있습니다. 각 Unit 페이지 안에서 Lesson과 Exercise를 탭으로 전환해 학습하세요.'
      ] },
      { type: 'text', paragraphs: ['**BC400 · ABAP 기초 (Unit 1–7 · 13)**'] },
      {
        type: 'table',
        headers: ['단계', 'BC400 Unit', '핵심 학습 내용', '상태'],
        rows: [
          ['기초 · 환경', '[[unit-01|Unit 1]] · [[unit-02|Unit 2]] · [[unit-03|Unit 3]]', 'SAP 요청 흐름 · Workbench/Package · 기본 문법 · 자료형 · 반복문 · 디버깅 (Ex 1–5)', '필기 정리 · 예제'],
          ['모듈화 · 객체', '[[unit-04|Unit 4]] · [[unit-05|Unit 5]]', 'FORM · Function Module · BAPI · Class · Structure · Internal Table (Ex 6–14)', '필기 정리 · 예제'],
          ['SQL · Report', '[[unit-06|Unit 6]] · [[unit-07|Unit 7]]', '데이터 모델 · Open SQL · Selection Screen · Classic Report (Ex 15–18 · 20–21)', '필기 정리 · 예제'],
          ['표준 조정', '[[unit-13|Unit 13]]', 'SAP Standard 소프트웨어 조정 (BC430 Unit 7 Append Structure 연계)', '필기 정리 · 연계']
        ]
      },
      { type: 'text', paragraphs: ['**BC430 · ABAP Dictionary (Unit 1–9 · Exercise 1–20)**'] },
      {
        type: 'table',
        headers: ['단계', 'BC430 Unit', '핵심 학습 내용', '상태'],
        rows: [
          ['개요 · 타입', '[[bc430-01|Unit 1]] · [[bc430-02|Unit 2]]', 'DDIC 3가지 기능 · Domain · Data Element · Flat/Deep Structure · Table Type · Type Group (Ex 1–4)', '필기 정리 · 예제'],
          ['테이블 · 성능', '[[bc430-03|Unit 3]] · [[bc430-04|Unit 4]]', 'Transparent Table · Technical Settings · Primary/Secondary Index · Table Buffer (Ex 5–7)', '진행 중 (Cluster/Pooled 예정)'],
          ['검사 · 종속성', '[[bc430-05|Unit 5]] · [[bc430-06|Unit 6]]', 'Fixed Values · Foreign Keys · Text Table(SPRAS) · Active/Inactive · Where-Used List (Ex 8–12)', '진행 중 (Ex 11 예정)'],
          ['변경 · View', '[[bc430-07|Unit 7]] · [[bc430-08|Unit 8]]', 'Table Conversion(SE14) · Append Structure(ZZ/YY) · Views · SM30 · Dynamic Attachment (Ex 13–17)', '진행 중 (View Cluster 예정)'],
          ['Search Help', '[[bc430-09|Unit 9]]', 'Elementary · Collective · Append Search Help · HANA Full-Text/Fuzzy · MATCHCODE/LISTBOX (Ex 18–20)', '진행 중 (Collective · Append 예정)']
        ]
      },
      { type: 'text', paragraphs: ['**BC410 · Screen Programming (Unit 1–9 · Exercise 1–12)**'] },
      {
        type: 'table',
        headers: ['단계', 'BC410 Unit', '핵심 학습 내용', '상태'],
        rows: [
          ['입문 · 인터페이스', '[[bc410-01|Unit 1]] · [[bc410-02|Unit 2]]', 'Dialog Model · SE51/SE41 · Attributes · OK_CODE/CHG · Dynamic Screen · Screen Sequence · Dialog Box · GUI Status/Title (Ex 1–4)', '필기 정리 · 예제'],
          ['요소 · 오류 처리', '[[bc410-03|Unit 3]] · [[bc410-04|Unit 4]]', 'Status Icon(ICON_CREATE) · Checkbox/Radio Button Group · Dialog Messages · Automatic Input Check · FIELD/CHAIN · AT EXIT-COMMAND · POPUP_TO_CONFIRM (Ex 5–6)', '진행 중 (Unit 4 완료 · Unit 3 일부 예정)'],
          ['화면 확장 · 제어', '[[bc410-05|Unit 5]] · [[bc410-06|Unit 6]] · [[bc410-07|Unit 7]]', 'Subscreens (CALL SUBSCREEN) · Tabstrip Controls (Local/PAI Scrolling) · Table Controls (Ex 7–10)', '진행 중 (Unit 5–6 완료 · Unit 7 예정)'],
          ['메뉴 · 분할 제어', '[[bc410-08|Unit 8]] · [[bc410-09|Unit 9]]', 'Context Menus · Splitter Control (Ex 11–12)', '준비 중']
        ]
      },
      { type: 'text', paragraphs: ['**BC405 · Programming ABAP Reports / ALV (Unit 1–10 · Exercise 1–25)**'] },
      {
        type: 'table',
        headers: ['단계', 'BC405 Unit', '핵심 학습 내용', '상태'],
        rows: [
          ['Report · Selection', '[[bc405-01|Unit 1]] · [[bc405-02|Unit 2]]', 'Standard Reports · Simple List(WRITE) · Selection Screens · Tabstrips · Variants · Runtime 변경 (Ex 1–6)', '준비 중'],
          ['ALV Grid', '[[bc405-03|Unit 3]] · [[bc405-04|Unit 4]] · [[bc405-05|Unit 5]]', 'Container Screen · ALV Grid Creation · Layout Variants · Field Catalog · Events · Custom Toolbar · Context Menu (Ex 7–15)', '준비 중'],
          ['데이터 조회', '[[bc405-06|Unit 6]] · [[bc405-07|Unit 7]]', 'Logical Databases(GET LATE) · Inner Join · Aggregate · GROUP BY · HAVING · ORDER BY (Ex 16–20)', '준비 중'],
          ['호출 · 배치 · SALV', '[[bc405-08|Unit 8]] · [[bc405-09|Unit 9]] · [[bc405-10|Unit 10]]', 'Calling Programs · Background Processing · ALV Object Model(Full Screen/Classic List ALV) (Ex 21–25)', '준비 중']
        ]
      }
    ];
  }
})();
