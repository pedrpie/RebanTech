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
 * Acesso à tabela {@code consultas} (atendimentos veterinários, listagem e remoção).
 */
public class ConsultaDAO {

    /**
     * Registra uma consulta veterinária para o {@code animalId} e devolve o ID gerado.
     */
    public int cadastrar(int animalId, String veterinario, String crmv, String data,
                         String motivo, String tipo, Double peso, Double temperatura,
                         String avaliacao, String diagnostico, String prescricao,
                         String recomendacoes, String retorno, String observacoes)
            throws SQLException {

        String sql = """
                INSERT INTO consultas
                    (animal_id, veterinario, crmv, data, motivo, tipo_atendimento,
                     peso_kg, temperatura_c, avaliacao_clinica, diagnostico,
                     prescricao, recomendacoes, data_retorno, observacoes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, animalId);
            ps.setString(2, veterinario);
            ps.setString(3, textoOuNull(crmv));
            ps.setDate(4, Date.valueOf(data));
            ps.setString(5, motivo);
            ps.setString(6, tipo);
            setDoubleOpcional(ps, 7, peso);
            setDoubleOpcional(ps, 8, temperatura);
            ps.setString(9, textoOuNull(avaliacao));
            ps.setString(10, textoOuNull(diagnostico));
            ps.setString(11, textoOuNull(prescricao));
            ps.setString(12, textoOuNull(recomendacoes));
            setDataOpcional(ps, 13, retorno);
            ps.setString(14, textoOuNull(observacoes));

            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt("id");
            }
        }
    }

    /**
     * Lista todas as consultas dos animais pertencentes ao {@code usuarioId}.
     */
    public List<Map<String, Object>> listar(int usuarioId) throws SQLException {
        String sql = """
                SELECT c.id, c.animal_id, c.veterinario, c.crmv, c.data, c.motivo,
                       c.tipo_atendimento, c.peso_kg, c.temperatura_c, c.avaliacao_clinica,
                       c.diagnostico, c.prescricao, c.recomendacoes, c.data_retorno, c.observacoes
                FROM consultas c
                JOIN animais a ON a.id = c.animal_id
                WHERE a.usuario_id = ?
                ORDER BY c.id DESC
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
                    item.put("veterinario", rs.getString("veterinario"));
                    item.put("crmv", rs.getString("crmv"));
                    item.put("data", rs.getString("data"));
                    item.put("motivo", rs.getString("motivo"));
                    item.put("tipo", rs.getString("tipo_atendimento"));
                    // Checa getObject antes de getDouble para não transformar NULL em 0.0.
                    item.put("peso", rs.getObject("peso_kg") == null ? null : rs.getDouble("peso_kg"));
                    item.put("temperatura", rs.getObject("temperatura_c") == null ? null : rs.getDouble("temperatura_c"));
                    item.put("avaliacao", rs.getString("avaliacao_clinica"));
                    item.put("diagnostico", rs.getString("diagnostico"));
                    item.put("prescricao", rs.getString("prescricao"));
                    item.put("recomendacoes", rs.getString("recomendacoes"));
                    item.put("retorno", rs.getString("data_retorno"));
                    item.put("observacoes", rs.getString("observacoes"));
                    lista.add(item);
                }
            }
        }
        return lista;
    }

    /**
     * Remove uma consulta garantindo pelo {@code USING animais} que pertence ao usuário.
     */
    public boolean remover(int id, int usuarioId) throws SQLException {
        String sql = """
                DELETE FROM consultas c
                USING animais a
                WHERE c.id = ? AND c.animal_id = a.id AND a.usuario_id = ?
                """;

        try (Connection conn = Conexao.conectar();
             PreparedStatement ps = conn.prepareStatement(sql)) {

            ps.setInt(1, id);
            ps.setInt(2, usuarioId);
            return ps.executeUpdate() > 0;
        }
    }

    private void setDataOpcional(PreparedStatement ps, int pos, String data) throws SQLException {
        if (data == null || data.isBlank()) {
            ps.setNull(pos, Types.DATE);
        } else {
            ps.setDate(pos, Date.valueOf(data));
        }
    }

    private void setDoubleOpcional(PreparedStatement ps, int pos, Double valor) throws SQLException {
        if (valor == null) {
            ps.setNull(pos, Types.NUMERIC);
        } else {
            ps.setDouble(pos, valor);
        }
    }

    private String textoOuNull(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }
}