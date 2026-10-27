# Trigger Event Task (EVENT)

Logix Designer v38 · instruction

The EVENT instruction triggers one execution of an event task.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-2 |  |

## Source syntax

**ST**

```text
EVENT(task_name);
```

| EVENT argument | Position | Matching source fields |
| --- | --- | --- |
| task_name | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: EVENT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Task | TASK | name | Event task to execute. If a task is specified that is not the Event task, the specified task will not be executed. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Task | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: EVENT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Task | TASK | name | Event task to execute. If a task is specified that is not the Event task, the specified task will not be executed. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Task | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/prog-control/trigger-event-task--event-.html` — SHA-256 `af73beb624dab2cf8bb7f8f73bc1cb36e5f01b7386c76630ca3754ab225ca1cd`
  - Instruction Set → prog-control → Trigger Event Task (EVENT)
