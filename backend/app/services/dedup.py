from app.models.schemas import ProcessEventResponse


class DedupStore:
    def __init__(self) -> None:
        self._results: dict[str, ProcessEventResponse] = {}

    def get(self, event_id: str) -> ProcessEventResponse | None:
        return self._results.get(event_id)

    def put(self, event_id: str, result: ProcessEventResponse) -> None:
        self._results[event_id] = result

    def clear(self) -> None:
        self._results.clear()


dedup_store = DedupStore()
