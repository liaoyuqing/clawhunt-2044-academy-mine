/**
 * 订单 #2044 会员空间平台「我的学习」页的演示数据（全部为虚构测试数据）。
 * 接口契约与提案一致：字段全部 snake_case，权益与金额只由接口下发，前端不做计算。
 */

export type MockScenario = 'member' | 'empty' | 'nonmember';

export const MOCK_SERVER_TIME = new Date('2026-12-01T00:00:00+08:00').getTime();

const HOUR = 60 * 60 * 1000;
const MIN = 60 * 1000;
const DAY = 24 * HOUR;

export interface MockSummary {
  completed_count: number;
  hours: number;
  is_entitlement_member: boolean;
  entitlement_left: number;
  entitlement_total: number;
  server_time: number;
}

export interface MockUpcomingItem {
  signup_id: string;
  course_name: string;
  session_label: string;
  start_at: number;
  end_at: number;
  venue_name: string;
  status: string;
  event_id: string | null;
  free_cancel_deadline: number;
  can_cancel: boolean;
  instructor_name: string;
  is_instructor: boolean;
}

export interface MockRecordItem {
  record_id: string;
  course_name: string;
  session_label: string;
  finished_at: number;
  duration_minutes: number;
  status: string;
  can_rate: boolean;
  rated: boolean;
}

export interface MockApplicationItem {
  application_id: string;
  camp_name: string;
  submitted_at: number;
  stage: string;
  stage_index: number;
  stage_total: number;
  can_reapply: boolean;
}

export interface MockDataset {
  summary: MockSummary;
  upcoming: MockUpcomingItem[];
  records: MockRecordItem[];
  applications: MockApplicationItem[];
}

function buildUpcoming(scenario: MockScenario): MockUpcomingItem[] {
  const items: MockUpcomingItem[] = [{
    signup_id: 'SU-2044-001',
    course_name: '客户关系管理实务',
    session_label: '第 3 期 · 周六 09:30',
    start_at: MOCK_SERVER_TIME + 2 * DAY,
    end_at: MOCK_SERVER_TIME + 2 * DAY + 3 * HOUR,
    venue_name: '云帆学习中心 · 3 层 301',
    status: 'signed_up',
    event_id: 'EV-2044-001',
    free_cancel_deadline: MOCK_SERVER_TIME - 30 * MIN,
    can_cancel: true,
    instructor_name: '苏砚',
    is_instructor: false,
  }, {
    signup_id: 'SU-2044-002',
    course_name: '数据分析入门',
    session_label: '第 7 期 · 周日 14:00',
    start_at: MOCK_SERVER_TIME + 3 * DAY,
    end_at: MOCK_SERVER_TIME + 3 * DAY + 2 * HOUR,
    venue_name: '云帆学习中心 · 5 层 508',
    status: 'signed_up',
    event_id: 'EV-2044-002',
    free_cancel_deadline: MOCK_SERVER_TIME + 12 * HOUR,
    can_cancel: true,
    instructor_name: '陈屿',
    is_instructor: false,
  }, {
    signup_id: 'SU-2044-003',
    course_name: '产品需求文档写作',
    session_label: '第 2 期 · 周六 10:00',
    start_at: MOCK_SERVER_TIME + 4 * DAY,
    end_at: MOCK_SERVER_TIME + 4 * DAY + 2 * HOUR,
    venue_name: '云帆学习中心 · 2 层 204',
    status: 'waitlisted',
    event_id: null,
    free_cancel_deadline: MOCK_SERVER_TIME + 48 * HOUR,
    can_cancel: true,
    instructor_name: '林知遥',
    is_instructor: false,
  }, {
    signup_id: 'SU-2044-004',
    course_name: '项目进度管理基础',
    session_label: '第 5 期 · 周日 09:00',
    start_at: MOCK_SERVER_TIME + 5 * DAY,
    end_at: MOCK_SERVER_TIME + 5 * DAY + 3 * HOUR,
    venue_name: '云帆学习中心 · 4 层 410',
    status: 'pending',
    event_id: null,
    free_cancel_deadline: MOCK_SERVER_TIME + 72 * HOUR,
    can_cancel: false,
    instructor_name: '周牧',
    is_instructor: false,
  }, {
    signup_id: 'SU-2044-005',
    course_name: '职场沟通与表达',
    session_label: '第 6 期 · 周六 15:00',
    start_at: MOCK_SERVER_TIME + 6 * DAY,
    end_at: MOCK_SERVER_TIME + 6 * DAY + 2 * HOUR,
    venue_name: '云帆学习中心 · 3 层 306',
    status: 'admitted',
    event_id: 'EV-2044-003',
    free_cancel_deadline: MOCK_SERVER_TIME + 72 * HOUR,
    can_cancel: true,
    instructor_name: '沈书宁',
    is_instructor: false,
  }, {
    signup_id: 'SU-2044-006',
    course_name: '数据可视化设计',
    session_label: '第 4 期 · 周日 16:30',
    start_at: MOCK_SERVER_TIME + 7 * DAY,
    end_at: MOCK_SERVER_TIME + 7 * DAY + 2 * HOUR,
    venue_name: '云帆学习中心 · 5 层 502',
    status: 'signed_up',
    event_id: null,
    free_cancel_deadline: MOCK_SERVER_TIME + 24 * HOUR,
    can_cancel: true,
    instructor_name: '顾清辞',
    is_instructor: false,
  }, {
    signup_id: 'SU-2044-007',
    course_name: '服务体验设计',
    session_label: '第 1 期 · 周六 13:00',
    start_at: MOCK_SERVER_TIME + 8 * DAY,
    end_at: MOCK_SERVER_TIME + 8 * DAY + 2 * HOUR,
    venue_name: '云帆学习中心 · 2 层 210',
    status: 'waitlisted',
    event_id: null,
    free_cancel_deadline: MOCK_SERVER_TIME + 96 * HOUR,
    can_cancel: true,
    instructor_name: '叶疏影',
    is_instructor: false,
  }, {
    signup_id: 'SU-2044-008',
    course_name: '结构化思考与复盘',
    session_label: '第 8 期 · 周日 10:30',
    start_at: MOCK_SERVER_TIME + 9 * DAY,
    end_at: MOCK_SERVER_TIME + 9 * DAY + 3 * HOUR,
    venue_name: '云帆学习中心 · 4 层 405',
    status: 'admitted',
    event_id: 'EV-2044-004',
    free_cancel_deadline: MOCK_SERVER_TIME + 120 * HOUR,
    can_cancel: true,
    instructor_name: '秦淮',
    is_instructor: false,
  }];
  return scenario === 'empty' ? [] : items;
}

function buildRecords(scenario: MockScenario): MockRecordItem[] {
  const items: MockRecordItem[] = [{
    record_id: 'REC-2044-001',
    course_name: '客户关系管理实务',
    session_label: '第 2 期 · 周六 09:30',
    finished_at: MOCK_SERVER_TIME - 2 * DAY,
    duration_minutes: 180,
    status: 'completed',
    can_rate: true,
    rated: false,
  }, {
    record_id: 'REC-2044-002',
    course_name: '数据分析入门',
    session_label: '第 6 期 · 周日 14:00',
    finished_at: MOCK_SERVER_TIME - 5 * DAY,
    duration_minutes: 120,
    status: 'completed',
    can_rate: true,
    rated: true,
  }, {
    record_id: 'REC-2044-003',
    course_name: '职场沟通与表达',
    session_label: '第 5 期 · 周六 15:00',
    finished_at: MOCK_SERVER_TIME - 8 * DAY,
    duration_minutes: 90,
    status: 'completed',
    can_rate: false,
    rated: true,
  }, {
    record_id: 'REC-2044-004',
    course_name: '产品需求文档写作',
    session_label: '第 1 期 · 周六 10:00',
    finished_at: MOCK_SERVER_TIME - 12 * DAY,
    duration_minutes: 150,
    status: 'completed',
    can_rate: true,
    rated: false,
  }, {
    record_id: 'REC-2044-005',
    course_name: '项目进度管理基础',
    session_label: '第 4 期 · 周日 09:00',
    finished_at: MOCK_SERVER_TIME - 15 * DAY,
    duration_minutes: 180,
    status: 'completed',
    can_rate: true,
    rated: false,
  }];
  return scenario === 'empty' ? [] : items;
}

function buildApplications(scenario: MockScenario): MockApplicationItem[] {
  const items: MockApplicationItem[] = [{
    application_id: 'APP-2044-001',
    camp_name: '云帆进阶训练营（2026 冬）',
    submitted_at: MOCK_SERVER_TIME - 20 * DAY,
    stage: 'reviewing',
    stage_index: 2,
    stage_total: 4,
    can_reapply: false,
  }, {
    application_id: 'APP-2044-002',
    camp_name: '云帆实践训练营（2026 冬）',
    submitted_at: MOCK_SERVER_TIME - 10 * DAY,
    stage: 'admitted',
    stage_index: 4,
    stage_total: 4,
    can_reapply: false,
  }, {
    application_id: 'APP-2044-003',
    camp_name: '云帆预备训练营（2027 春）',
    submitted_at: MOCK_SERVER_TIME - 2 * DAY,
    stage: 'submitted',
    stage_index: 1,
    stage_total: 4,
    can_reapply: false,
  }];
  return scenario === 'empty' ? [] : items;
}

export function buildMockDataset(scenario: MockScenario): MockDataset {
  const isMember = scenario !== 'nonmember';
  const summary: MockSummary = {
    completed_count: scenario === 'empty' ? 0 : 5,
    hours: scenario === 'empty' ? 0 : 6.5,
    is_entitlement_member: isMember,
    entitlement_left: scenario === 'empty' ? 0 : 4,
    entitlement_total: scenario === 'nonmember' ? 0 : 8,
    server_time: MOCK_SERVER_TIME,
  };
  return {
    summary,
    upcoming: buildUpcoming(scenario),
    records: buildRecords(scenario),
    applications: buildApplications(scenario),
  };
}

export const MOCK_SCENARIO_LABEL: Record<MockScenario, string> = {
  member: '权益会员（有数据）',
  empty: '空数据',
  nonmember: '非权益会员',
};
