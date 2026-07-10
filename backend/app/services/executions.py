from app.models.schemas import ProcessEventResponse


class ExecutionStore:
    def __init__(self) -> None:
        self._executions: dict[str, ProcessEventResponse] = {}

    def get(self, execution_id: str) -> ProcessEventResponse | None:
        return self._executions.get(execution_id)

    def put(self, execution_id: str, result: ProcessEventResponse) -> None:
        self._executions[execution_id] = result

    def clear(self) -> None:
        self._executions.clear()


execution_store = ExecutionStore()
