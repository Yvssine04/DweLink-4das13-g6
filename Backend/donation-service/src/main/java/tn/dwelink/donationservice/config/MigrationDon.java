package tn.dwelink.donationservice.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Rend don.medicament_id facultatif dans les bases creees avant les dons hors catalogue.
 * ddl-auto=update ajoute la colonne nom_medicament, mais ne retire jamais un NOT NULL existant.
 */
@Component
public class MigrationDon implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(MigrationDon.class);

    private final JdbcTemplate jdbc;

    public MigrationDon(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        Integer obligatoire = jdbc.queryForObject("""
                select count(*) from information_schema.columns
                where table_schema = current_schema() and table_name = 'don'
                  and column_name = 'medicament_id' and is_nullable = 'NO'
                """, Integer.class);
        if (obligatoire != null && obligatoire > 0) {
            jdbc.execute("alter table don alter column medicament_id drop not null");
            log.info("Migration : don.medicament_id est maintenant facultatif");
        }
    }
}
