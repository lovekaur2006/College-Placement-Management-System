-- =====================================================
-- CPMS - Schema
-- Run first:  mysql -u root -p < sql/001_schema.sql
-- =====================================================

CREATE DATABASE IF NOT EXISTS placement_portal;
USE placement_portal;

-- 1. Students allowed to register -----------------------
CREATE TABLE IF NOT EXISTS authorized_students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    roll_no VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    branch VARCHAR(20) NOT NULL,
    batch YEAR NOT NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_authorized_email (email)
);

-- 2. Login credentials ----------------------------------
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('ADMIN','STUDENT') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_user_email (email)
);

-- 3. Student placement profiles -------------------------
CREATE TABLE IF NOT EXISTS student_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    roll_no VARCHAR(20) NOT NULL UNIQUE,
    course VARCHAR(50) NOT NULL,
    branch VARCHAR(20) NOT NULL,
    batch YEAR NOT NULL,
    tenth_percentage DECIMAL(5,2) NOT NULL,
    twelfth_percentage DECIMAL(5,2) NOT NULL,
    cgpa DECIMAL(4,2) NOT NULL,
    active_backlogs INT DEFAULT 0,
    phone_number VARCHAR(15),
    resume_path VARCHAR(255),
    profile_completed BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
               ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_profile_rollno (roll_no),
    CONSTRAINT fk_profile_user FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Placement drives -----------------------------------
CREATE TABLE IF NOT EXISTS placement_drives (
    id INT AUTO_INCREMENT PRIMARY KEY,
    company_name VARCHAR(100) NOT NULL,
    company_logo VARCHAR(255),
    package_lpa DECIMAL(5,2) NOT NULL,
    job_role VARCHAR(100) NOT NULL,
    jd_pdf_path VARCHAR(255),
    google_form_link VARCHAR(500),
    min_tenth DECIMAL(5,2) NOT NULL,
    min_twelfth DECIMAL(5,2) NOT NULL,
    min_cgpa DECIMAL(4,2) NOT NULL,
    max_backlogs INT DEFAULT 0,
    deadline DATETIME NOT NULL,
    location VARCHAR(100),
    description TEXT,
    status ENUM('ACTIVE','CLOSED') DEFAULT 'ACTIVE',
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_drive_company (company_name),
    CONSTRAINT fk_drive_admin FOREIGN KEY (created_by)
        REFERENCES users(id) ON DELETE CASCADE
);

-- 5. Eligible branches per drive ------------------------
CREATE TABLE IF NOT EXISTS drive_branches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    drive_id INT NOT NULL,
    branch VARCHAR(20) NOT NULL,
    CONSTRAINT fk_drive_branch FOREIGN KEY (drive_id)
        REFERENCES placement_drives(id) ON DELETE CASCADE
);

-- 6. Eligible students per drive ------------------------
CREATE TABLE IF NOT EXISTS drive_eligibility (
    id INT AUTO_INCREMENT PRIMARY KEY,
    drive_id INT NOT NULL,
    student_id INT NOT NULL,
    eligible_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_eligibility (drive_id, student_id),
    KEY idx_eligibility_drive (drive_id),
    CONSTRAINT fk_eligibility_drive FOREIGN KEY (drive_id)
        REFERENCES placement_drives(id) ON DELETE CASCADE,
    CONSTRAINT fk_eligibility_student FOREIGN KEY (student_id)
        REFERENCES student_profiles(id) ON DELETE CASCADE
);

-- 7. Notifications --------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_notification_student (student_id),
    CONSTRAINT fk_notification_student FOREIGN KEY (student_id)
        REFERENCES student_profiles(id) ON DELETE CASCADE
);

-- 8. Applications ---------------------------------------
CREATE TABLE IF NOT EXISTS applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    drive_id INT NOT NULL,
    student_id INT NOT NULL,
    status ENUM('APPLIED','SHORTLISTED','INTERVIEW','SELECTED','REJECTED')
           DEFAULT 'APPLIED',
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
               ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_application (drive_id, student_id),
    KEY idx_application_student (student_id),
    CONSTRAINT fk_application_drive FOREIGN KEY (drive_id)
        REFERENCES placement_drives(id) ON DELETE CASCADE,
    CONSTRAINT fk_application_student FOREIGN KEY (student_id)
        REFERENCES student_profiles(id) ON DELETE CASCADE
);
