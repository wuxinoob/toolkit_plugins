<script setup lang="ts">
import { ref } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';
import { AlignLeft, Minimize2 } from '@lucide/vue';

const sampleSql = 'select u.id, u.username, u.email, o.order_id, o.amount from users u left join orders o on u.id = o.user_id where u.status = 1 and (o.amount > 100 or o.status = "paid") group by u.id, u.username order by o.amount desc limit 20;';

const inputVal = ref(sampleSql);
const outputVal = ref('');
const uppercaseKeywords = ref(true);

const KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'LEFT JOIN', 'RIGHT JOIN',
  'INNER JOIN', 'FULL JOIN', 'CROSS JOIN', 'JOIN', 'ON', 'GROUP BY',
  'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION ALL', 'UNION',
  'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'CREATE TABLE',
  'DROP TABLE', 'ALTER TABLE', 'IN', 'NOT IN', 'BETWEEN', 'LIKE', 'IS NULL',
  'IS NOT NULL', 'AS', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'ASC', 'DESC'
];

const MAJOR_CLAUSES = [
  'SELECT', 'FROM', 'WHERE', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN',
  'FULL JOIN', 'JOIN', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT',
  'OFFSET', 'UNION ALL', 'UNION', 'INSERT INTO', 'VALUES', 'UPDATE',
  'SET', 'DELETE FROM'
];

const formatSql = () => {
  if (!inputVal.value.trim()) {
    outputVal.value = '';
    return;
  }

  let sql = inputVal.value.trim();
  // 先把多余空格折叠
  sql = sql.replace(/\s+/g, ' ');

  // 大小写转换关键字
  KEYWORDS.forEach((kw) => {
    const reg = new RegExp(`\\b${kw}\\b`, 'gi');
    sql = sql.replace(reg, uppercaseKeywords.value ? kw.toUpperCase() : kw.toLowerCase());
  });

  // 主子句前添加换行
  MAJOR_CLAUSES.forEach((clause) => {
    const target = uppercaseKeywords.value ? clause.toUpperCase() : clause.toLowerCase();
    const reg = new RegExp(`\\s+(${target})\\b`, 'g');
    sql = sql.replace(reg, `\n$1`);
  });

  // AND / OR 换行并双空格缩进
  ['AND', 'OR'].forEach((op) => {
    const target = uppercaseKeywords.value ? op.toUpperCase() : op.toLowerCase();
    const reg = new RegExp(`\\s+(${target})\\b`, 'g');
    sql = sql.replace(reg, `\n  $1`);
  });

  // 逗号后面保证有空格
  sql = sql.replace(/,\s*/g, ', ');

  outputVal.value = sql.trim();
};

const minifySql = () => {
  if (!inputVal.value.trim()) {
    outputVal.value = '';
    return;
  }
  outputVal.value = inputVal.value.replace(/\s+/g, ' ').trim();
};

formatSql();
</script>

<template>
  <div class="sql-formatter-container">
    <div class="toolbar">
      <label class="checkbox-label">
        <input
          v-model="uppercaseKeywords"
          type="checkbox"
          @change="formatSql"
        />
        <span>关键字大写 (UPPERCASE)</span>
      </label>

      <div class="action-buttons">
        <button class="tb-btn tb-btn-primary" @click="formatSql">
          <AlignLeft :size="13" />
          <span>美化 SQL</span>
        </button>
        <button class="tb-btn" @click="minifySql">
          <Minimize2 :size="13" />
          <span>压缩为单行</span>
        </button>
      </div>
    </div>

    <div class="editors-grid">
      <CodeEditor
        v-model="inputVal"
        label="输入 SQL 语句"
        placeholder="在此粘贴 SQL 查询语句..."
        :rows="18"
        @update:model-value="formatSql"
      />
      <CodeEditor
        :model-value="outputVal"
        label="格式化结果"
        placeholder="格式化 SQL 将在此显示..."
        readonly
        :rows="18"
      />
    </div>
  </div>
</template>

<style scoped>
.sql-formatter-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 8px 12px;
  background: var(--color-surface-2, var(--color-surface));
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--color-ink);
  cursor: pointer;
}

.action-buttons {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}

.editors-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (max-width: 768px) {
  .editors-grid {
    grid-template-columns: 1fr;
  }
}
</style>
