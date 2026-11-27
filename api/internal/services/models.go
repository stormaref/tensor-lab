package services

// Null profiles preserve deletions of seeded members across restarts.
type memberRow struct {
	ID       string  `gorm:"column:id;type:text;primaryKey;not null"`
	Profile  *string `gorm:"column:profile;type:text"`
	Portrait []byte  `gorm:"column:portrait;type:blob"`
	Revision *int    `gorm:"column:revision;not null;default:1"`
}

func (memberRow) TableName() string { return "members" }

type paperRow struct {
	Key      string `gorm:"column:dblp_key;type:text;primaryKey;not null"`
	Document string `gorm:"column:paper;type:text;not null"`
}

func (paperRow) TableName() string { return "imported_papers" }
