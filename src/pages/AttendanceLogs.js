import React, { useEffect, useMemo, useState } from 'react';
import { Table, Select, Tag } from 'antd';
import db from '../firebase';

const EVENT_LABEL = { am: '오전', pm: '오후', event: '행사' };
const STATUS_LABEL = { present: '출석', absent: '결석', excused: '공결' };
const GROUPS = ['소프라노', '알토', '테너', '베이스', '기악부', '기타'];

// 출석 저장 기록(attendance_logs). 저장 1회가 1행이고, 펼치면 단원별 변경 내역이 보인다.
const AttendanceLogs = () => {
  const [logs, setLogs] = useState([]);
  const [dateFilter, setDateFilter] = useState('all');

  useEffect(() => {
    db.from('attendance_logs').select('*').order('saved_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) console.error('Error fetching logs:', error);
        else setLogs(data);
      });
  }, []);

  const dates = useMemo(() => [...new Set(logs.map(l => l.date))].sort().reverse(), [logs]);
  const shown = dateFilter === 'all' ? logs : logs.filter(l => l.date === dateFilter);

  const columns = [
    { title: '저장 시각', dataIndex: 'saved_at', width: 150,
      render: v => new Date(v).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) },
    { title: '출석일', dataIndex: 'date', width: 100 },
    { title: '예배', dataIndex: 'event_type', width: 60, render: v => EVENT_LABEL[v] || v },
    { title: '저장한 계정', dataIndex: 'user', width: 180 },
    { title: '파트별 체크 인원', dataIndex: 'entries',
      render: entries => GROUPS
        .map(g => [g, entries.filter(e => e.group === g).length])
        .filter(([, n]) => n > 0)
        .map(([g, n]) => <Tag key={g}>{g === '기타' ? '지휘/기타' : g} {n}</Tag>) },
  ];

  const entryColumns = [
    { title: '파트', dataIndex: 'group', width: 90 },
    { title: '이름', dataIndex: 'name', width: 90 },
    { title: '변경', render: (_, e) => e.from === e.to
      ? STATUS_LABEL[e.to]
      : `${STATUS_LABEL[e.from] || e.from} → ${STATUS_LABEL[e.to] || e.to}` },
    { title: '사유', dataIndex: 'reason' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold">출석 체크 기록</h1>
        <Select value={dateFilter} onChange={setDateFilter} style={{ width: 140 }}
          options={[{ value: 'all', label: '전체 날짜' }, ...dates.map(d => ({ value: d, label: d }))]} />
      </div>
      <Table rowKey="id" size="small" columns={columns} dataSource={shown} scroll={{ x: 700 }}
        pagination={{ pageSize: 30 }}
        expandable={{ expandedRowRender: log => (
          <Table rowKey="id" size="small" pagination={false} columns={entryColumns}
            dataSource={[...log.entries].sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group))} />
        ) }} />
    </div>
  );
};

export default AttendanceLogs;
