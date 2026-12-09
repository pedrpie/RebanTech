package dao;

import db.Conexao;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Acesso à tabela {@code vacinas} (cadastro, listagem por usuário e remoção).
 */
public class VacinaDAO {

    /**
     * Registra uma aplicação de vacina para o {@code animalId} informado e devolve o ID gerado.
     */
    public int cadastrar(int animalId, String nome, String data, String dose,
                         String lote, String proxima, String responsavel, String observacoes)
            throws SQLException {

        String sql = """
                INSERT INTO vacinas
                    (animal_id, nome, data_aplicacao, dose, lote, proxima_dose, responsavel, observacoes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, animalId);
            ps.setString(2, nome);
            ps.setDate(3, Date.valueOf(data));
            ps.setString(4, dose);
            ps.setString(5, textoOuNull(lote));

            // Próxima dose é opcional; grava NULL quando não preenchida.
            if (proxima == null || proxima.isBlank()) {
                ps.setNull(6, Types.DATE);
            } else {
                ps.setDate(6, Date.valueOf(proxima));
            }

            ps.setString(7, responsavel);
            ps.setString(8, textoOuNull(observacoes));

            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt("id");
            }
        }
    }

    /**
     * Lista todas as vacinas dos animais pertencentes ao {@code usuarioId}.
     */
    public List<Map<String, Object>> listar(int usuarioId) throws SQLException {
        // JOIN com animais porque o vínculo com usuario_id fica na tabela animais.
        String sql = """
                SELECT v.id, v.animal_id, v.nome, v.data_aplicacao, v.dose,
                       v.lote, v.proxima_dose, v.responsavel, v.observacoes
                FROM vacinas v
                JOIN animais a ON a.id = v.animal_id
                WHERE a.usuario_id = ?
                ORDER BY v.id DESC
                """;

        List<Map<String, Object>> lista = new ArrayList<>();

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, usuarioId);

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", rs.getInt("id"));
                    item.put("animalId", rs.getInt("animal_id"));
                    item.put("nome", rs.getString("nome"));
                    item.put("data", rs.getString("data_aplicacao"));
                    item.put("dose", rs.getString("dose"));
                    item.put("lote", rs.getString("lote"));
                    item.put("proxima", rs.getString("proxima_dose"));
                    item.put("responsavel", rs.getString("responsavel"));
                    item.put("observacoes", rs.getString("observacoes"));
                    lista.add(item);
                }
            }
        }
        return lista;
    }

    /**
     * Remove uma vacina garantindo via {@code USING animais} que pertence ao usuário logado.
     */
    public boolean remover(int id, int usuarioId) throws SQLException {
        String sql = """
                DELETE FROM vacinas v
                USING animais a
                WHERE v.id = ? AND v.animal_id = a.id AND a.usuario_id = ?
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, id);
            ps.setInt(2, usuarioId);
            return ps.executeUpdate() > 0;
        }
    }

    private String textoOuNull(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }
}