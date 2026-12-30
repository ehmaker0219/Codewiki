// Course descriptions are maintained separately from the imported academy timetable.
(() => {
  const classicCatalog = 'https://cdn.training.sap.com/uploads/Course_Schedule.pdf#page=2';
  const classic = 'Classic ABAP';
  const cloud = 'ABAP Cloud';
  const courses = {
    UX399: {
      area: '웹 기초', title: 'Web Development Basics (JavaScript, HTML5 and CSS3)',
      summary: 'HTML5와 CSS3로 화면을 구성하고 JavaScript와 jQuery로 사용자 입력에 반응하는 동작을 만듭니다.',
      source: 'https://cdn.training.sap.com/cdn/pdf/SAP-MENA.pdf/AE/EN#page=5'
    },
    UX400: {
      area: 'SAPUI5', title: 'Developing UIs with SAPUI5',
      summary: 'XML View와 Controller로 화면을 구성하고 Data Binding으로 OData의 값을 화면에 표시합니다.',
      source: 'https://training.sap.com/course/ux400-developing-uis-with-sapui5-classroom-024-us-en'
    },
    BC400: {
      area: classic, title: 'ABAP Workbench Foundations',
      summary: 'ABAP Workbench에서 Report를 작성하며 Internal Table에 데이터를 담고, Selection Screen에서 받은 조건으로 조회합니다.',
      source: classicCatalog, textbook: 'bc400'
    },
    BC430: {
      area: classic, title: 'ABAP Dictionary',
      summary: 'SE11에서 Domain과 Data Element로 필드의 타입을 정하고, Database Table과 Foreign Key를 정의합니다.',
      source: 'https://training.sap.com/course/bc430-abap-dictionary-classroom-015-us-en', textbook: 'bc430'
    },
    BC405: {
      area: classic, title: 'Programming ABAP Reports',
      summary: 'Selection Screen에서 조회 조건을 받고 여러 Table에서 읽은 데이터를 SAP List Viewer (ALV)로 표시합니다.',
      source: classicCatalog, textbook: 'bc405'
    },
    BC410: {
      area: classic, title: 'Programming User Dialogs with Classical Screens (Dynpros)',
      summary: 'Screen Painter로 Dynpro를 만들고 사용자 입력과 화면 전환을 제어합니다. Subscreen과 Tabstrip Control로 화면을 구성합니다.',
      source: 'https://training.sap.com/course/bc410-programming-user-dialogs-with-classical-screens-dynpros-classroom-015-us-en', textbook: 'bc410'
    },
    BC414: {
      area: classic, title: 'Programming Database Updates',
      summary: '여러 변경을 하나의 SAP LUW로 묶고 Lock Object와 Update Task로 같은 데이터를 동시에 수정할 때의 충돌을 관리합니다.',
      source: 'https://training.sap.com/course/bc414-programming-database-updates-virtual-class-remoteclassroom-015-us-en', textbook: 'bc414'
    },
    BC401: {
      area: classic, title: 'ABAP Objects',
      summary: 'Class와 Interface를 정의하고 Method를 호출합니다. Inheritance와 Polymorphism으로 구현을 확장하는 방법을 배웁니다.',
      source: classicCatalog, textbook: 'bc401'
    },
    S4D400: {
      area: cloud, title: 'Basic ABAP Programming',
      summary: 'Eclipse의 ABAP Development Tools (ADT)에서 ABAP SQL과 객체지향 문법을 익히고 간단한 RAP 앱을 만듭니다.',
      source: 'https://training.sap.com/course/s4d400'
    },
    S4D401: {
      area: cloud, title: 'Intermediate ABAP Programming',
      summary: 'ABAP 코드를 테스트하고 Internal Table 처리 성능을 개선합니다. ABAP SQL로 계산을 DB에 맡기는 방법도 배웁니다.',
      source: 'https://training.sap.com/course/s4d401'
    },
    S4D430: {
      area: cloud, title: 'Data Modelling in ABAP Dictionary and ABAP Core Data Services',
      summary: 'ABAP Dictionary에서 Database Table을 정의하고 CDS View Entity와 Association으로 데이터 간 관계를 표현합니다.',
      source: 'https://training.sap.com/course/s4d430'
    },
    S4D437: {
      area: cloud, title: 'Building Transactional Apps with the ABAP RESTful Application Programming Model',
      summary: 'RAP Business Object의 생성·수정·삭제 동작을 정의하고 OData Service로 제공합니다. Draft를 사용해 작업 중인 변경을 저장합니다.',
      source: 'https://training.sap.com/course/s4d437'
    },
    GW100: {
      area: 'SAP Gateway', title: 'SAP Gateway - Building OData Services',
      summary: 'SAP Gateway에서 Data Model을 정의하고 OData Service를 통해 데이터를 조회·생성·수정·삭제합니다.',
      source: 'https://learning.sap.com/courses/building-odata-services-with-sap-gateway'
    },
    UX410: {
      area: 'SAP Fiori', title: 'Developing SAP Fiori UIs',
      summary: 'SAP Fiori Design Guidelines에 맞춰 화면을 설계하고 SAP Fiori Launchpad에서 앱 사이의 이동을 구성합니다.',
      source: 'https://training.sap.com/course/ux410-developing-sap-fiori-uis-classroom-024-us-en'
    },
    HA400: {
      area: 'ABAP for SAP HANA', title: 'ABAP Programming for SAP HANA',
      summary: 'Open SQL, CDS, AMDP를 사용해 SAP HANA에서 데이터를 처리하고 실행 성능을 분석합니다.',
      source: 'https://cdn.training.sap.com/cdn/course-pdf/HA400_EN_Col18_CO_A4.pdf/G/EN/HA400/018#page=5'
    }
  };
  function describe(title) {
    if (/^(POU[1-4]|RAP POU)$/.test(title)) {
      return { area: '아카데미 실습', courses: [] };
    }
    const rap = title.endsWith('(RAP)');
    const codes = (rap ? title.slice(0, -5) : title).split('/');
    const matched = codes.filter(code => Object.hasOwn(courses, code)).map(code => ({ code, ...courses[code] }));
    if (!matched.length) return null;
    const areas = [...new Set(matched.map(course => course.area))];
    return { area: areas.join(' · '), courses: matched, cloud: areas.includes(cloud), rap };
  }
  window.CodeWikiScheduleCourses = { describe };
})();
