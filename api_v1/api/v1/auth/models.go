package auth

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"strings"
	"time"
)

const (
	ProviderEmail   = "email"
	ProviderTwitch  = "twitch"
	ProviderYouTube = "youtube"

	BanNeverExpires int64 = 0
)

var (
	ErrInvalidProvider = errors.New("invalid proof-of-account provider")
	ErrDuplicatePOA    = errors.New("account already exists for proof-of-account")
	ErrBannedPOA       = errors.New("proof-of-account is banned")
	ErrMissingEmail    = errors.New("email is required")
	ErrInvalidCode     = errors.New("invalid email code")
	ErrSRCAlreadySet   = errors.New("src user id is already claimed on this account")
)

type Account struct {
	ID          int64  `json:"id"`
	POA         string `json:"poa"`
	POAID       string `json:"poa_id"`
	POAAt       int64  `json:"poa_at"`
	TwitchID    string `json:"twitch_id,omitempty"`
	TwitchAt    int64  `json:"twitch_at,omitempty"`
	YouTubeID   string `json:"youtube_id,omitempty"`
	YouTubeAt   int64  `json:"youtube_at,omitempty"`
	EmailHash   string `json:"email_hash,omitempty"`
	EmailAt     int64  `json:"email_at,omitempty"`
	SRCUserID   int64  `json:"src_user_id,omitempty"`
	SRCLinkedAt int64  `json:"src_linked_at,omitempty"`
	TokenHash   string `json:"token_hash,omitempty"`
	TokenAt     int64  `json:"token_at,omitempty"`
	CreatedAt   int64  `json:"created_at"`
	Banned      bool   `json:"banned"`
	BannedAt    int64  `json:"banned_at,omitempty"`
	BanReason   string `json:"ban_reason,omitempty"`
	BanSource   string `json:"ban_source,omitempty"`
	BanExpiresAt int64 `json:"ban_expires_at,omitempty"`
}

type Ban struct {
	ID           int64  `json:"id"`
	AccountID    int64  `json:"account_id"`
	Provider     string `json:"provider"`
	ProviderID   string `json:"provider_id"`
	Reason       string `json:"reason"`
	Source       string `json:"source"`
	CreatedAt    int64  `json:"created_at"`
	BanExpiresAt int64  `json:"ban_expires_at"`
}

func (b Ban) Active(now int64) bool {
	return b.BanExpiresAt == BanNeverExpires || b.BanExpiresAt > now
}

func NormalizeProvider(provider string) string {
	return strings.ToLower(strings.TrimSpace(provider))
}

func ValidRegistrationProvider(provider string) bool {
	switch NormalizeProvider(provider) {
	case ProviderEmail, ProviderTwitch, ProviderYouTube:
		return true
	default:
		return false
	}
}

func NormalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func EmailHash(email string) string {
	sum := sha256.Sum256([]byte(NormalizeEmail(email)))
	return hex.EncodeToString(sum[:])
}

func NowUnix() int64 {
	return time.Now().UTC().Unix()
}
