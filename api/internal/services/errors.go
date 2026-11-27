package services

type ErrorKind uint8

const (
	Invalid ErrorKind = iota
	Missing
	Conflict
	TooLarge
	Upstream
)

type Error struct {
	Kind    ErrorKind
	Message string
}

func (e *Error) Error() string { return e.Message }

func failure(kind ErrorKind, message string) error {
	return &Error{Kind: kind, Message: message}
}
