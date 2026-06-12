package auth

import (
	"errors"
	"testing"
)

type captureSender struct {
	email string
	code  string
}

func (s *captureSender) SendEmailCode(email string, code string) error {
	s.email = email
	s.code = code
	return nil
}

func testService(now int64) (*Service, *MemoryStore, *captureSender) {
	store := NewMemoryStore()
	sender := &captureSender{}
	service := NewService(store, sender)
	service.now = func() int64 { return now }
	service.code = func() string { return "123456" }
	return service, store, sender
}

func TestAccountCreationViaEmail(t *testing.T) {
	service, _, sender := testService(1000)
	if err := service.RequestEmailCode("Runner@Example.COM"); err != nil {
		t.Fatalf("request email code: %v", err)
	}
	if sender.email != "runner@example.com" || sender.code != "123456" {
		t.Fatalf("unexpected email send: %#v", sender)
	}
	account, err := service.VerifyEmailCode("runner@example.com", "123456")
	if err != nil {
		t.Fatalf("verify email code: %v", err)
	}
	if account.ID == 0 || account.POA != ProviderEmail || account.EmailHash == "" {
		t.Fatalf("unexpected account: %#v", account)
	}
	if account.SRCUserID != 0 {
		t.Fatalf("registration must not bind SRC user: %#v", account)
	}
}

func TestDuplicatePOADetection(t *testing.T) {
	service, _, _ := testService(1000)
	if err := service.RequestEmailCode("runner@example.com"); err != nil {
		t.Fatalf("request first code: %v", err)
	}
	if _, err := service.VerifyEmailCode("runner@example.com", "123456"); err != nil {
		t.Fatalf("verify first code: %v", err)
	}
	if err := service.RequestEmailCode("runner@example.com"); err != nil {
		t.Fatalf("request second code: %v", err)
	}
	_, err := service.VerifyEmailCode("runner@example.com", "123456")
	if !errors.Is(err, ErrDuplicatePOA) {
		t.Fatalf("expected duplicate POA error, got %v", err)
	}
}

func TestBannedPOARejection(t *testing.T) {
	service, store, _ := testService(1000)
	_, err := store.AddBan(Ban{
		Provider:     ProviderEmail,
		ProviderID:   EmailHash("runner@example.com"),
		BanExpiresAt: BanNeverExpires,
	})
	if err != nil {
		t.Fatalf("add ban: %v", err)
	}
	err = service.RequestEmailCode("runner@example.com")
	if !errors.Is(err, ErrBannedPOA) {
		t.Fatalf("expected banned POA error, got %v", err)
	}
}

func TestTemporaryBanExpiryBehavior(t *testing.T) {
	service, store, _ := testService(1000)
	_, err := store.AddBan(Ban{
		Provider:     ProviderEmail,
		ProviderID:   EmailHash("runner@example.com"),
		BanExpiresAt: 999,
	})
	if err != nil {
		t.Fatalf("add ban: %v", err)
	}
	if err := service.RequestEmailCode("runner@example.com"); err != nil {
		t.Fatalf("expired temporary ban should self-resolve: %v", err)
	}
}

func TestSRCUserIDClaimFieldBehavior(t *testing.T) {
	service, store, _ := testService(1000)
	if err := service.RequestEmailCode("runner@example.com"); err != nil {
		t.Fatalf("request email code: %v", err)
	}
	account, err := service.VerifyEmailCode("runner@example.com", "123456")
	if err != nil {
		t.Fatalf("verify email code: %v", err)
	}
	claimed, err := ClaimSRCPlaceholder(store, account.ID, 52, 1200)
	if err != nil {
		t.Fatalf("claim src: %v", err)
	}
	if claimed.SRCUserID != 52 || claimed.SRCLinkedAt != 1200 {
		t.Fatalf("src claim fields not set: %#v", claimed)
	}
	_, err = ClaimSRCPlaceholder(store, account.ID, 99, 1300)
	if !errors.Is(err, ErrSRCAlreadySet) {
		t.Fatalf("expected src already set error, got %v", err)
	}
}
