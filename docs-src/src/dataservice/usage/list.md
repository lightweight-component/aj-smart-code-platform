---
title: 基本概念
subTitle: 2024-12-05 by Frank Cheung
description: 基本概念
date: 2022-01-05
tags:
  - 基本概念
layout: layouts/docs-cn.njk
---
# 前端调用 FastCRUD 通用查询

用 **GET** 请求，把筛选条件放在 URL 查询参数里。下面假设后端已注册 `staff` 命名空间，支持 `name`、`status` 字段。

## 1. 选择接口

| 接口 | 用途 |
| --- | --- |
| `/common_api/staff/list` | 不分页查询 |
| `/common_api/staff/page_no?pageNo=1&pageSize=20` | 按页码查询 |
| `/common_api/staff/page?start=0&limit=20` | 按偏移量查询 |

如果项目通过 `/api` 转发请求，实际路径就是 `/api/common_api/staff/...`。

## 2. 添加筛选条件

| 参数示例 | 含义 |
| --- | --- |
| `q_status=1` | `status` 等于 `1` |
| `q_status=1&q_status=2` | `status` 等于 `1` 或 `2` |
| `ql_name=张` | 姓名包含“张” |
| `ql_name=张&ql_name=李` | 姓名包含“张”或“李” |
| `lo=and` | 不同筛选条件要同时满足；不传时默认是 `OR` |

**多值用同名参数重复传递**，不要写成 `q_status=1,2` 或 `q_status[]=1`。空白值会被忽略；如果筛选条件全为空，就不会添加前端筛选。普通搜索表单建议显式传 `lo=and`。

## 3. JavaScript 示例

查第一页：状态为 `1`，并且姓名包含“张”或“李”。

```js
const params = new URLSearchParams({
  pageNo: '1',
  pageSize: '20',
  q_status: '1',
  lo: 'and',
});

params.append('ql_name', '张');
params.append('ql_name', '李');

const response = await fetch(`/common_api/staff/page_no?${params}`);
if (!response.ok) throw new Error(`查询失败：${response.status}`);

const result = await response.json();
```

`URLSearchParams` 会自动编码中文和空格。分页结果用 `list` 渲染表格，用 `totalCount` 设置总条数；如果项目统一包装了响应，就从 `result.data` 中读取。
