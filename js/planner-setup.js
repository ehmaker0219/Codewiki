// The first run of a Program is independent of the optional action catalog.
// Persist only stable step IDs. A review, jump or shortcut never completes work.
(() => {
  'use strict';
  const screen = window.CodeWikiAlvTemplate.screen;
  const step = (id, title, where, instruction, code) => ({ id, title, where, instruction, code });
  const group = (name, reference, ...steps) => ({ name, reference, steps });
  const packages = step('package', '실습할 Package 열기', 'SE80 · Repository Browser',
    'Package를 선택하고 과제에 지정된 Package 이름을 입력한 뒤 Enter를 누르세요. Package를 우클릭해 Create → Program을 선택하세요.');
  const save = step('save', 'Program 저장하기', 'Save · Package → Change Request',
    '앞에서 연 Package와 수업용 Workbench Request를 선택해 저장하세요. 왼쪽 Programs 아래에 방금 만든 이름이 보이는지 확인하세요.');
  const workflows = {
    report: [
      group('Program 생성', 'unit-02', packages,
        step('report', 'Executable Program 만들기', 'SE80 · Create Program → Attributes',
          '과제의 Program 이름을 입력하세요. 한 파일로 시작하면 With TOP Include를 해제하세요. Title을 입력하고 Type에서 Executable Program을 선택하세요.'),
        save),
      group('실행 위치 정하기', 'abap-thinking-flow',
        step('event', '실행할 코드를 넣을 자리 만들기', 'Main Program · REPORT 아래',
          '자동으로 생성된 REPORT 문과 이름을 확인하세요. 아래 문장이 없으면 한 번만 넣으세요. 변수와 검색조건은 이 문장 위에, 실행할 코드는 아래에 작성해요.',
          window.CodeWikiAlvTemplate.executionEvent)),
      group('첫 실행', 'unit-02',
        step('activate', '저장하고 Activate하기', 'ABAP Editor · Main Program',
          'Ctrl + S로 저장하고 Ctrl + F2로 Syntax Check를 실행하세요. 오류가 없으면 Ctrl + F3으로 Activate하세요.'),
        step('run', 'F8로 실행해 보기', 'ABAP Editor · Execute (F8)',
          'F8을 누르고 오류 없이 실행되는지 확인하세요. 아직 출력 코드를 넣지 않았다면 결과 목록이 없어도 돼요.'))
    ],
    screen: [
      group('Program 생성', 'build', packages,
        step('pool', 'Module Pool 만들기', 'SE80 · Create Program → Attributes',
          '과제의 Program 이름을 입력하고 With TOP Include를 선택하세요. TOP Include 이름을 확인하고 Title과 Type M (Module Pool)을 지정하세요.'),
        save),
      group('Include 준비', 'build',
        step('o01', '화면 표시용 O01 만들기', 'Main Program · TOP Include 아래',
          'O01 Include 줄의 맨 앞에 있는 *를 지우고 저장하세요. Include 이름을 더블클릭해 생성하고 저장한 뒤 F3으로 돌아오세요.'),
        step('i01', '입력 처리용 I01 만들기', 'Main Program · O01 Include 아래',
          'I01 Include 줄의 *를 지우고 저장하세요. 이름을 더블클릭해 생성한 뒤 돌아오세요. F01은 FORM을 쓸 때 같은 방법으로 만드세요.'),
        step('command', '버튼 명령을 받을 변수 선언하기', 'TOP Include · PROGRAM 아래',
          'TOP Include 이름을 더블클릭해 OK_CODE를 한 번만 선언하세요. 화면에 쓸 Structure를 정했다면 TABLES도 여기에 선언하세요. Ctrl + F3으로 먼저 Activate해야 나중에 Layout에서 불러올 수 있어요.', screen.command)),
      group('Screen 0100 연결', 'build',
        step('create0100', '첫 Screen 만들기', 'SE80 · Program 우클릭 → Create → Screen',
          'Screen 번호에 0100을 입력하세요. Attributes에서 Short Description을 적고 Screen Type은 Normal로 두세요.'),
        step('screen', '첫 화면을 계속 표시하도록 설정하기', 'Screen 0100 · Attributes → Sequence',
          'Next Screen에 0100을 입력하고 저장하세요.'),
        step('ok', '화면의 OK 필드에 변수 연결하기', 'Screen 0100 · Element List',
          '맨 아래 Type이 OK인 행의 Name에 TOP에서 선언한 OK_CODE를 입력하고 저장하세요.')),
      group('T-Code 준비', 'build',
        step('transaction', '실행할 T-Code 만들기', 'SE93 · Create → Dialog Transaction',
          'Module Pool은 F8로 실행할 수 없어서 T-Code가 필요해요. 과제에서 정한 이름이 없으면 Program 이름에서 SAPM을 빼고 지으세요. Short Text를 입력하고 Start object에서 1번 Program and screen (dialog transaction)을 고르세요. Program에 Main Program 이름, Screen에 0100을 넣고 저장하세요.')),
      group('화면과 버튼 동작', 'structure',
        step('flow', 'PBO와 PAI에서 실행할 MODULE 연결하기', 'Screen 0100 · Flow Logic',
          '기본으로 생긴 두 PROCESS 문을 포함해 아래처럼 맞추고 저장하세요. PBO는 표시 전, PAI는 사용자가 버튼을 누른 뒤 실행돼요.',
          screen.flow),
        step('status', '버튼과 제목 연결하기', 'O01 Include · MODULE status_0100 OUTPUT',
          'Flow Logic에서 STATUS_0100을 더블클릭해 O01에 만드세요. MODULE과 ENDMODULE 사이의 SET 문 두 줄을 아래처럼 바꾸세요.', screen.status),
        step('keys', '뒤로·취소·종료 버튼 등록하기', 'S100 · GUI Status → Function Keys',
          'SET PF-STATUS의 S100을 더블클릭해 GUI Status를 만드세요. Back에 BACK, Cancel에 CANCEL, Exit에 EXIT를 입력하고 Activate하세요.'),
        step('title', '화면 제목 등록하기', 'T100 · GUI Title',
          'O01로 돌아가 SET TITLEBAR의 T100을 더블클릭하세요. 화면 제목을 입력하고 All Titles에서 Activate하세요.'),
        step('clear', '화면을 표시하기 전에 이전 명령 비우기', 'O01 Include · MODULE clear_ok_code OUTPUT',
          'Flow Logic에서 CLEAR_OK_CODE를 더블클릭해 O01에 만드세요. MODULE과 ENDMODULE 사이에 넣으세요.', screen.clear),
        step('buttons', '누른 버튼에 따라 돌아가거나 종료하기', 'I01 Include · MODULE user_command_0100 INPUT',
          'Flow Logic에서 USER_COMMAND_0100을 더블클릭해 I01에 만드세요. MODULE과 ENDMODULE 사이에 넣으세요.', screen.buttons)),
      group('첫 실행', 'build',
        step('activate', 'Program 전체를 Activate하기', 'SE80 · Main Program → Activate',
          '저장하고 Ctrl + F2로 Syntax Check를 실행하세요. 오류가 없으면 SE80에서 Main Program을 우클릭해 Activate를 누르고 Include, Screen 0100, GUI Status와 GUI Title을 한꺼번에 선택하세요.'),
        step('run', '첫 화면과 버튼 확인하기', 'SAP GUI · Command Field',
          '명령 칸에 /n과 만든 T-Code를 붙여 입력하고 Enter를 누르세요. 0100의 제목을 확인하고 Back(F3)으로 돌아오세요. 다시 실행해 Cancel과 Exit도 확인하세요. 버튼이 반응하지 않으면 OK 필드의 OK_CODE와 Function Code의 대소문자를 확인하세요.'))
    ]
  };
  const stepsFor = program => workflows[program].flatMap(g => g.steps);
  const hasStep = (program, id) => Object.hasOwn(workflows, program) && stepsFor(program).some(s => s.id === id);

  function create({ esc, icon, guide, lists }) {
    let tab, selected;
    function reset(nextTab) {
      tab = nextTab;
      selected = undefined;
    }
    function view(plan) {
      const groups = workflows[plan.program];
      const steps = stepsFor(plan.program);
      const done = s => plan.prepared.includes(s.id);
      const count = steps.filter(done).length;
      const full = count === steps.length;
      // Existing projects with saved features can go straight back to them.
      const preparing = tab ? tab === 'prepare' : !full && (count > 0 || !plan.items.length);
      const current = steps.find(s => s.id === selected) || steps.find(s => !done(s)) || steps[0];
      return { groups, steps, count, full, done, preparing, current };
    }
    function render(plan) {
      const { groups, steps, count, done, full, preparing, current } = view(plan);
      const total = steps.length;
      const tabs = `<nav class="cp-phases" aria-label="Program 작업 순서">
        <button type="button" data-prep="prepare" ${preparing ? 'aria-current="step"' : ''}>
          <b>${full ? icon('check') : '1'}</b>기본 준비 <small>${full ? '완료' : count + ' / ' + total}</small>
        </button>${icon('right')}
        <button type="button" data-prep="actions" ${!preparing ? 'aria-current="step"' : ''}><b>2</b>추가 기능</button>
      </nav>`;
      if (!preparing) return { tabs };
      const index = steps.indexOf(current);
      const section = groups.find(g => g.steps.includes(current));
      const topic = guide.topicFor(plan.program + '-start', plan.program);
      const ref = topic.links.find(l => l.docId === section.reference || l.tab === section.reference);
      const link = ref && guide.documentLink(ref);
      const number = n => String(n).padStart(2, '0');
      const code = current.code && (window.CodeWikiApp?.renderEditorCode?.(current.code) || esc(current.code));
      const last = full ? index === total - 1 : !done(current) && count === total - 1;
      const outline = groups.map((g,i) => {
        const complete = g.steps.filter(done).length;
        const target = g.steps.find(s => !done(s)) || g.steps[0];
        return `<button type="button" data-prep="go" data-value="${target.id}" ${g === section ? 'aria-current="step"' : ''}>
          <b>${complete === g.steps.length ? icon('check') : number(i + 1)}</b>
          ${esc(g.name)}<small>${complete} / ${g.steps.length}</small></button>`;
      }).join('');
      const body = `<div class="cp-prep">
        <nav aria-label="기본 준비 순서">${outline}</nav>
        <section class="cp-prep-card" aria-label="현재 준비 단계">
          <div class="cp-road-status"><strong>${esc(section.name)}</strong>
            <progress value="${count}" max="${total}" aria-label="기본 준비 진행률"></progress>${count} / ${total} 완료</div>
          <h2 tabindex="-1"><span>${number(index + 1)}</span> ${esc(current.title)}</h2>
          <div class="cp-prep-location">${esc(current.where)}</div>
          <p>${esc(current.instruction)}</p>
          ${code ? `<div class="cp-quick-code"><div class="cp-action-copy">ABAP
            <button type="button" data-prep-copy="${current.id}" aria-label="${esc(current.title)} 코드 복사">복사</button></div>
            <div class="block-code-wrap foundation-snippet-code"><pre><code>${code}</code></pre></div></div>` : ''}
          ${link ? `<span class="cp-concept">${link}</span>` : ''}
          <footer>
            <button type="button" class="cp-back-btn" data-prep="go" data-value="${steps[index-1]?.id || ''}" ${!index ? 'disabled' : ''}>${icon('back')} 이전</button>
            ${done(current) ? `<button type="button" data-prep="undo" data-value="${current.id}">완료 취소</button>` : ''}
            <button type="button" class="cp-primary" data-prep="next" data-value="${current.id}">
              ${last ? (full ? '추가 기능 고르기' : '완료하고 추가 기능 고르기') : done(current) ? '다음 단계' : '완료하고 다음'} ${icon('arrow')}
            </button>
          </footer>
        </section>
      </div>`;
      return { tabs, body };
    }
    function progress(plan, op, id) {
      if (op === 'prepare' || op === 'actions') return reset(op);
      if (!hasStep(plan.program, id)) return;
      if (op === 'go') { selected = id; return; }
      const { steps, current, done } = view(plan);
      if (current.id !== id) return;
      if (op === 'undo') {
        if (lists.setPrepared(plan, id, false)) selected = id;
        return;
      }
      if (op !== 'next') return;
      if (!done(current) && !lists.setPrepared(plan, id, true)) return;
      const later = steps.slice(steps.indexOf(current) + 1);
      // Review finished steps in order. On completion, pick up any gaps
      // left by jumping between sections before advancing to the catalog.
      const next = done(current) ? later[0] : later.find(s => !done(s));
      const target = next || steps.find(s => s !== current && !done(s));
      if (!target) return reset('actions');
      selected = target.id;
    }
    function source(plan, id) {
      const { current } = view(plan);
      return current.id === id ? current.code : undefined;
    }
    return { render, reset, progress, source };
  }
  window.CodeWikiPlannerSetup = { create, hasStep };
})();
