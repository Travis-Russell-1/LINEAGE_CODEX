package auth

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"sync"
)

type AccountStore interface {
	CreateAccount(account Account) (Account, error)
	GetAccount(id int64) (Account, bool, error)
	UpdateAccount(account Account) error
	FindAccountByPOA(provider string, providerID string) (Account, bool, error)
	FindActiveBan(provider string, providerID string, now int64) (Ban, bool, error)
	AddBan(ban Ban) (Ban, error)
	PutEmailCode(emailHash string, codeHash string, expiresAt int64) error
	ConsumeEmailCode(emailHash string, codeHash string, now int64) (bool, error)
}

type EmailCodeSender interface {
	SendEmailCode(email string, code string) error
}

type Service struct {
	store AccountStore
	send  EmailCodeSender
	now   func() int64
	code  func() string
}

func NewService(store AccountStore, send EmailCodeSender) *Service {
	return &Service{
		store: store,
		send:  send,
		now:   NowUnix,
		code:  GenerateEmailCode,
	}
}

func (s *Service) RequestEmailCode(email string) error {
	email = NormalizeEmail(email)
	if email == "" {
		return ErrMissingEmail
	}
	emailHash := EmailHash(email)
	if _, banned, err := s.store.FindActiveBan(ProviderEmail, emailHash, s.now()); err != nil || banned {
		if err != nil {
			return err
		}
		return ErrBannedPOA
	}
	code := s.code()
	if err := s.store.PutEmailCode(emailHash, HashToken(code), s.now()+600); err != nil {
		return err
	}
	return s.send.SendEmailCode(email, code)
}

func (s *Service) VerifyEmailCode(email string, code string) (Account, error) {
	email = NormalizeEmail(email)
	if email == "" {
		return Account{}, ErrMissingEmail
	}
	emailHash := EmailHash(email)
	now := s.now()
	if _, banned, err := s.store.FindActiveBan(ProviderEmail, emailHash, now); err != nil || banned {
		if err != nil {
			return Account{}, err
		}
		return Account{}, ErrBannedPOA
	}
	if existing, ok, err := s.store.FindAccountByPOA(ProviderEmail, emailHash); err != nil || ok {
		if err != nil {
			return Account{}, err
		}
		return existing, ErrDuplicatePOA
	}
	ok, err := s.store.ConsumeEmailCode(emailHash, HashToken(code), now)
	if err != nil {
		return Account{}, err
	}
	if !ok {
		return Account{}, ErrInvalidCode
	}
	return s.store.CreateAccount(Account{
		POA:       ProviderEmail,
		POAID:     emailHash,
		POAAt:     now,
		EmailHash: emailHash,
		EmailAt:   now,
		TokenHash: HashToken(fmt.Sprintf("%s:%d", emailHash, now)),
		TokenAt:   now,
		CreatedAt: now,
	})
}

func ClaimSRCPlaceholder(store AccountStore, accountID int64, srcUserID int64, now int64) (Account, error) {
	account, ok, err := store.GetAccount(accountID)
	if err != nil {
		return Account{}, err
	}
	if !ok {
		return Account{}, fmt.Errorf("account not found: %d", accountID)
	}
	if account.SRCUserID != 0 && account.SRCUserID != srcUserID {
		return Account{}, ErrSRCAlreadySet
	}
	account.SRCUserID = srcUserID
	account.SRCLinkedAt = now
	return account, store.UpdateAccount(account)
}

func GenerateEmailCode() string {
	var b [4]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "000000"
	}
	n := int(b[0])<<24 | int(b[1])<<16 | int(b[2])<<8 | int(b[3])
	if n < 0 {
		n = -n
	}
	return fmt.Sprintf("%06d", n%1000000)
}

func HashToken(value string) string {
	sum := sha256.Sum256([]byte(value))
	return hex.EncodeToString(sum[:])
}

type MemoryStore struct {
	mu          sync.Mutex
	nextID      int64
	accounts    map[int64]Account
	poaLookup   map[string]int64
	bans        []Ban
	emailCodes  map[string]emailCode
}

type emailCode struct {
	hash      string
	expiresAt int64
}

func NewMemoryStore() *MemoryStore {
	return &MemoryStore{
		nextID:     1,
		accounts:   map[int64]Account{},
		poaLookup:  map[string]int64{},
		emailCodes: map[string]emailCode{},
	}
}

func (s *MemoryStore) CreateAccount(account Account) (Account, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	key := poaKey(account.POA, account.POAID)
	if _, exists := s.poaLookup[key]; exists {
		return Account{}, ErrDuplicatePOA
	}
	account.ID = s.nextID
	s.nextID++
	s.accounts[account.ID] = account
	s.poaLookup[key] = account.ID
	return account, nil
}

func (s *MemoryStore) GetAccount(id int64) (Account, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	account, ok := s.accounts[id]
	return account, ok, nil
}

func (s *MemoryStore) UpdateAccount(account Account) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if _, ok := s.accounts[account.ID]; !ok {
		return fmt.Errorf("account not found: %d", account.ID)
	}
	s.accounts[account.ID] = account
	return nil
}

func (s *MemoryStore) FindAccountByPOA(provider string, providerID string) (Account, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	id, ok := s.poaLookup[poaKey(provider, providerID)]
	if !ok {
		return Account{}, false, nil
	}
	return s.accounts[id], true, nil
}

func (s *MemoryStore) FindActiveBan(provider string, providerID string, now int64) (Ban, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, ban := range s.bans {
		if NormalizeProvider(ban.Provider) == NormalizeProvider(provider) && ban.ProviderID == providerID && ban.Active(now) {
			return ban, true, nil
		}
	}
	return Ban{}, false, nil
}

func (s *MemoryStore) AddBan(ban Ban) (Ban, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	ban.ID = int64(len(s.bans) + 1)
	s.bans = append(s.bans, ban)
	return ban, nil
}

func (s *MemoryStore) PutEmailCode(emailHash string, codeHash string, expiresAt int64) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.emailCodes[emailHash] = emailCode{hash: codeHash, expiresAt: expiresAt}
	return nil
}

func (s *MemoryStore) ConsumeEmailCode(emailHash string, codeHash string, now int64) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	stored, ok := s.emailCodes[emailHash]
	if !ok || stored.hash != codeHash || stored.expiresAt <= now {
		return false, nil
	}
	delete(s.emailCodes, emailHash)
	return true, nil
}

func poaKey(provider string, providerID string) string {
	return NormalizeProvider(provider) + ":" + providerID
}
