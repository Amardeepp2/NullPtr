-- 1. Users (no dependencies)
CREATE TABLE users (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    username        VARCHAR(50)  NOT NULL UNIQUE,
    email           VARCHAR(100) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    institute       VARCHAR(150),
    profile_photo   VARCHAR(255) NOT NULL,
    is_verified     TINYINT(1)   DEFAULT 0,
    is_banned       TINYINT(1)   DEFAULT 0,
    created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Keywords (no dependencies)
CREATE TABLE keywords (
    id      INT AUTO_INCREMENT PRIMARY KEY,
    keyword VARCHAR(100) NOT NULL UNIQUE
);

-- 3. Notes (depends on users)
CREATE TABLE notes (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    user_id             INT          NOT NULL,
    title               VARCHAR(255) NOT NULL,
    description         TEXT         NOT NULL,
    file_url            TEXT,
    file_type           VARCHAR(100),
    allow_public_author TINYINT(1)   DEFAULT 1,
    is_hidden           TINYINT(1)   DEFAULT 0,
    created_at          TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    views               INT          DEFAULT 0,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Note Keywords (depends on notes + keywords)
CREATE TABLE note_keywords (
    note_id    INT NOT NULL,
    keyword_id INT NOT NULL,
    PRIMARY KEY (note_id, keyword_id),

    FOREIGN KEY (note_id)    REFERENCES notes(id)    ON DELETE CASCADE,
    FOREIGN KEY (keyword_id) REFERENCES keywords(id) ON DELETE CASCADE
);

-- 5. Downloads (depends on users + notes)
CREATE TABLE downloads (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    user_id       INT,
    note_id       INT       NOT NULL,
    downloaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE
);

-- 6. Votes (depends on users + notes)
CREATE TABLE votes (
    user_id    INT NOT NULL,
    note_id    INT NOT NULL,
    vote_type  ENUM('upvote', 'downvote') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, note_id),

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE
);

-- 7. Reports (depends on users + notes)
CREATE TABLE reports (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    reporter_id INT NOT NULL,
    note_id     INT NOT NULL,
    reason      TEXT,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (note_id)     REFERENCES notes(id) ON DELETE CASCADE
);

-- 8. Search History (depends on users)
CREATE TABLE search_history (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT          NOT NULL,
    search_term VARCHAR(255) NOT NULL,
    created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 9. User Bans (depends on users)
CREATE TABLE user_bans (
    id        INT AUTO_INCREMENT PRIMARY KEY,
    user_id   INT NOT NULL,
    reason    TEXT,
    banned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 10. Email Verifications (depends on users)
CREATE TABLE email_verifications (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT         NOT NULL,
    otp_code    VARCHAR(10) NOT NULL,
    expires_at  DATETIME    NOT NULL,
    is_used     TINYINT(1)  DEFAULT 0,

    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);