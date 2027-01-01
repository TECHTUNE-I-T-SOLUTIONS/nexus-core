package com.techtune.nexus.user.persistence;

import com.techtune.nexus.user.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    @Query(value = "SELECT DISTINCT u.* FROM users u JOIN user_tenant_memberships m ON u.id = m.user_id WHERE m.tenant_id = :tenantId", nativeQuery = true)
    List<User> findByTenantId(@Param("tenantId") UUID tenantId);
}
