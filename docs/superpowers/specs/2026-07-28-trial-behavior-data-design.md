# 试次行为数据记录设计

## 目标
在不改变实验流程、界面和奖励逻辑的前提下，补充每一轮的可分析行为数据：

1. 信息收集阶段按顺序点击的节点；
2. 每个节点的稳定位置编码和本局祭司类型；
3. 路线规划阶段选定的路线；
4. 试炼阶段每位祭司的 θ 区间和滑块值。

## 节点位置编码
使用从根节点沿树结构生成的稳定路径编码：

- `ROOT`
- `L1`、`R1`
- `L1U2`、`L1D2`、`R1U2`、`R1R2`
- 继续拼接第 3、4 层方向标识。

每个节点同时保留数值 `nodeId`，避免破坏现有数据和地图逻辑。

## 数据结构
每轮 `currentTrialData` 增加：

```js
phase1: {
  steps: [],
  revealedNodes: [],
  explorationOrder: [
    { step, nodeId, positionCode, fromNodeId, fromPositionCode, timestamp }
  ],
  nodeTypesByPosition: {
    ROOT: null,
    L1: 'A',
    ...
  }
},
phase2: {
  plannedRoute: [nodeId, ...],
  plannedRouteDetails: [
    { order, nodeId, positionCode }
  ]
},
phase3: {
  trials: [
    {
      nodeId,
      positionCode,
      priestType,
      sliderTheta,
      thetaRange: { lower, upper },
      ...existingResultFields
    }
  ]
}
```

`priestLayout` 继续保留，新增字段用于分析和可读导出。

## 记录时机

- 节点完成 3 秒揭示后：追加 `explorationOrder` 并更新 `steps`、`revealedNodes`；无效点击不进入 `explorationOrder`；
- 用户进入路线规划时：封存当前 `explorationOrder`、`steps` 和 `revealedNodes`；
- 路线完成时：同时保存数值路线和 `plannedRouteDetails`；
- 提交每位祭司的 θ 时：记录 `positionCode` 和 `thetaRange`；
- JSON 自动包含新增结构；CSV 增加探索顺序、节点类型、路线编码和四位祭司的 θ 上下界列。

## 兼容性
不删除或改变已有字段，不改变状态机、奖励、路线选择和试炼计算逻辑。

