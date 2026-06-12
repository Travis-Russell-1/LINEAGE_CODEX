package auth

import "fmt"

const (
	RedisAccountsTwitch  = "srio.l.accounts.twitch"
	RedisAccountsYouTube = "srio.l.accounts.youtube"
	RedisAccountsEmail   = "srio.l.accounts.email"
	RedisAccountsSRC     = "srio.l.accounts.src"
	RedisBansTwitch      = "srio.l.bans.twitch"
	RedisBansYouTube     = "srio.l.bans.youtube"
	RedisBansEmail       = "srio.l.bans.email"
)

type LookupIndex interface {
	GetScore(key string, member string) (int64, bool, error)
	PutScore(key string, member string, score int64) error
	DeleteScore(key string, member string) error
}

func AccountLookupKey(provider string) (string, error) {
	switch NormalizeProvider(provider) {
	case ProviderTwitch:
		return RedisAccountsTwitch, nil
	case ProviderYouTube:
		return RedisAccountsYouTube, nil
	case ProviderEmail:
		return RedisAccountsEmail, nil
	default:
		return "", fmt.Errorf("%w: %s", ErrInvalidProvider, provider)
	}
}

func BanLookupKey(provider string) (string, error) {
	switch NormalizeProvider(provider) {
	case ProviderTwitch:
		return RedisBansTwitch, nil
	case ProviderYouTube:
		return RedisBansYouTube, nil
	case ProviderEmail:
		return RedisBansEmail, nil
	default:
		return "", fmt.Errorf("%w: %s", ErrInvalidProvider, provider)
	}
}

func LookupMember(provider string, id string) (string, error) {
	switch NormalizeProvider(provider) {
	case ProviderEmail:
		if NormalizeEmail(id) == "" {
			return "", ErrMissingEmail
		}
		return EmailHash(id), nil
	case ProviderTwitch, ProviderYouTube:
		return id, nil
	default:
		return "", fmt.Errorf("%w: %s", ErrInvalidProvider, provider)
	}
}

func SRCAccountLookupMember(srcUserID int64) string {
	return fmt.Sprintf("%d", srcUserID)
}
