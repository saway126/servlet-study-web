// Java Servlet MVC study portal application logic

// 1. Database of codes with matching files, line numbers, and explanation annotations.
const fileDatabase = {
    "web-xml": {
        name: "webapp/WEB-INF/web.xml",
        type: "xml",
        explanation: "Tomcat 컨테이너가 *.do 요청을 수신하면 com.greenwear.servlet.DispatcherServlet 클래스로 포워딩하도록 서블릿 매핑을 설정하는 웹 애플리케이션 배치 기술서(Deployment Descriptor)입니다.",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<web-app xmlns="http://xmlns.jcp.org/xml/ns/javaee"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://xmlns.jcp.org/xml/ns/javaee web-app_4_0.xsd"
         version="4.0">

    <display-name>BC Card EZBaro MVC Portal</display-name>

    <!-- [1단계] 인코딩 필터 설정 (한글 깨짐 방지) -->
    <filter>
        <filter-name>encodingFilter</filter-name>
        <filter-class>com.greenwear.filter.EncodingFilter</filter-class>
        <init-param>
            <param-name>encoding</param-name>
            <param-value>UTF-8</param-value>
        </init-param>
    </filter>
    <filter-mapping>
        <filter-name>encodingFilter</filter-name>
        <url-pattern>/*</url-pattern>
    </filter-mapping>

    <!-- [2단계] Front Controller 서블릿 등록 -->
    <servlet>
        <servlet-name>dispatcherServlet</servlet-name>
        <servlet-class>com.greenwear.servlet.DispatcherServlet</servlet-class>
        <load-on-startup>1</load-on-startup>
    </servlet>
    
    <!-- [3단계] 이지바로 모든 비즈니스 요청(*.do)을 프론트 컨트롤러로 매핑 -->
    <servlet-mapping>
        <servlet-name>dispatcherServlet</servlet-name>
        <url-pattern>*.do</url-pattern>
    </servlet-mapping>

</web-app>`
    },
    "dispatcher-servlet": {
        name: "src/com/greenwear/servlet/DispatcherServlet.java",
        type: "java",
        explanation: "Front Controller 패턴의 핵심입니다. *.do 확장자로 들어오는 모든 HTTP GET/POST 요청을 단일 입구에서 받아, URL 경로에 매핑된 Action 컨트롤러를 찾아 execute()를 호출한 뒤 뷰 페이지로 이동(forward/redirect)시킵니다.",
        content: `package com.greenwear.servlet;

import com.greenwear.action.Action;
import com.greenwear.action.ActionForward;
import com.greenwear.action.subsidy.SubsidyApplyAction;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

public class DispatcherServlet extends HttpServlet {

    // URL 경로 -> Action 객체 매핑 맵
    private final Map<String, Action> actionMap = new HashMap<>();

    @Override
    public void init() throws ServletException {
        // [초기화] 이지바로 보조금 신청 URL(/subsidy/apply)에 매핑될 Action 등록
        actionMap.put("/subsidy/apply", new SubsidyApplyAction());
        System.out.println("[DispatcherServlet] 이지바로 요청 매핑 테이블 초기화 완료.");
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        process(req, resp);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        process(req, resp);
    }

    private void process(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        // 1. *.do 요청 URL에서 ContextPath를 제거하여 순수 논리 경로 추출
        String uri = req.getRequestURI();
        String context = req.getContextPath();
        String path = uri.substring(context.length());
        if (path.endsWith(".do")) {
            path = path.substring(0, path.length() - 3);
        }

        // 2. 매핑 맵에서 알맞은 비즈니스 Action 인스턴스 검색
        Action action = actionMap.get(path);
        if (action == null) {
            resp.sendError(404, "요청된 Action을 찾을 수 없음: " + path);
            return;
        }

        ActionForward forward = null;
        try {
            // 3. 다형성을 이용해 Action.execute()를 호출 (HTTP 요청 처리 위임)
            forward = action.execute(req, resp);
        } catch (Exception e) {
            e.printStackTrace();
            req.setAttribute("errorMsg", e.getMessage());
            forward = ActionForward.forward("/WEB-INF/views/error.jsp");
        }

        // 4. 리턴받은 ActionForward 정보에 맞춰 Forward 또는 Redirect 수행
        if (forward != null && forward.getPath() != null) {
            if (forward.isRedirect()) {
                resp.sendRedirect(forward.getPath());
            } else {
                req.getRequestDispatcher(forward.getPath()).forward(req, resp);
            }
        }
    }
}`
    },
    "action-interface": {
        name: "src/com/greenwear/action/Action.java",
        type: "java",
        explanation: "모든 개별 비즈니스 컨트롤러가 일관성 있게 구현하도록 정의한 인터페이스입니다. 다형성을 제공하여 DispatcherServlet이 구체적인 Action 타입과 무관하게 execute() 메소드 호출이 가능하게 만듭니다.",
        content: `package com.greenwear.action;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/**
 * Command Pattern 인터페이스.
 * 요청을 처리하고 이동경로 정보를 담은 ActionForward 객체를 반환합니다.
 */
public interface Action {
    ActionForward execute(HttpServletRequest request, HttpServletResponse response) 
            throws Exception;
}`
    },
    "subsidy-apply-action": {
        name: "src/com/greenwear/action/subsidy/SubsidyApplyAction.java",
        type: "java",
        explanation: "연구비/보조금 집행 신청(/subsidy/apply.do) 요청 처리를 전담하는 Action 클래스입니다. HTTP 파라미터를 파싱하여 VO 객체에 담고, 비즈니스 처리 객체인 Proc를 호출한 후 결과를 바인딩하여 뷰로 포워딩합니다.",
        content: `package com.greenwear.action.subsidy;

import com.greenwear.action.Action;
import com.greenwear.action.ActionForward;
import com.greenwear.proc.SubsidyProc;
import com.greenwear.vo.SubsidyVO;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

public class SubsidyApplyAction implements Action {

    private final SubsidyProc subsidyProc = new SubsidyProc();

    @Override
    public ActionForward execute(HttpServletRequest request, HttpServletResponse response) throws Exception {
        
        // GET 방식 요청: 보조금 청구 신청 폼 페이지로 단순 이동
        if ("GET".equalsIgnoreCase(request.getMethod())) {
            return ActionForward.forward("/WEB-INF/views/subsidy/applyForm.jsp");
        }

        // POST 방식 요청: 폼 필드 파라미터 수신 및 검증 처리
        long researchId = Long.parseLong(request.getParameter("researchId"));
        String category = request.getParameter("category");
        long amount = Long.parseLong(request.getParameter("amount"));
        String vendor = request.getParameter("vendor");
        String purpose = request.getParameter("purpose");

        // VO(DTO) 객체 생성 및 데이터 바인딩
        SubsidyVO vo = new SubsidyVO();
        vo.setResearchId(researchId);
        vo.setCategory(category);
        vo.setAmount(amount);
        vo.setVendor(vendor);
        vo.setPurpose(purpose);

        // [비즈니스 레이어 호출] SubsidyProc 객체로 핵심 업무 로직 전달
        boolean isApproved = subsidyProc.applySubsidy(vo);

        if (isApproved) {
            request.setAttribute("resultMsg", "연구비 집행 승인이 완료되었습니다.");
            request.setAttribute("subsidyDetail", vo);
            return ActionForward.forward("/WEB-INF/views/subsidy/applySuccess.jsp");
        } else {
            request.setAttribute("resultMsg", "연구비 예산 한도 초과 혹은 카드가 올바르지 않습니다.");
            return ActionForward.forward("/WEB-INF/views/subsidy/applyFail.jsp");
        }
    }
}`
    },
    "subsidy-proc": {
        name: "src/com/greenwear/proc/SubsidyProc.java",
        type: "java",
        explanation: "비즈니스 로직(서비스) 레이어입니다. BC카드 이지바로 시스템의 핵심 규칙인 '과제 잔여 예산 한도 검증'을 수행하고, 적합하면 트랜잭션을 걸어 DB 예산 차감 및 영수증 삽입 연산을 조율합니다. HTTP 서블릿 API로부터 완벽히 격리된 POJO 객체입니다.",
        content: `package com.greenwear.proc;

import com.greenwear.dao.SubsidyDAO;
import com.greenwear.vo.SubsidyVO;
import java.sql.SQLException;

public class SubsidyProc {

    private final SubsidyDAO subsidyDAO = new SubsidyDAO();

    /**
     * 연구비 집행 청구 업무 프로세스
     */
    public boolean applySubsidy(SubsidyVO vo) throws SQLException {
        // [비즈니스 룰 1] 필수 파라미터 및 청구 금액 검증
        if (vo.getAmount() <= 0) {
            throw new IllegalArgumentException("청구 금액은 0원보다 커야 합니다.");
        }

        // [비즈니스 룰 2] 예산 비목 한도 검증 (DAO를 통한 과제 잔액 조회)
        long currentBudget = subsidyDAO.selectRemainingBudget(vo.getResearchId(), vo.getCategory());
        System.out.println("[SubsidyProc] 요청금액: " + vo.getAmount() + "원 / 잔여예산: " + currentBudget + "원");

        if (currentBudget < vo.getAmount()) {
            System.out.println("[SubsidyProc] [반려] 잔여 예산 한도가 부족합니다.");
            return false;
        }

        // [비즈니스 룰 3] 잔액 검증 통과 시 트랜잭션 수행 (영수증 삽입 + 예산 차감)
        boolean transactionResult = false;
        try {
            // DAO 내 트랜잭션 처리 위임 (AutoCommit 비활성화 및 DB 업데이트 수행)
            transactionResult = subsidyDAO.insertSubsidyTransaction(vo);
        } catch (SQLException e) {
            System.err.println("[SubsidyProc] 트랜잭션 처리 중 오류 발생: " + e.getMessage());
            throw e;
        }

        return transactionResult;
    }
}`
    },
    "subsidy-dao": {
        name: "src/com/greenwear/dao/SubsidyDAO.java",
        type: "java",
        explanation: "데이터 액세스 객체(DAO)입니다. XmlMapper를 통해 XML Mapper 파일에 작성된 외부 SQL 쿼리를 읽어와 JDBC Statement 객체를 활용해 실제 데이터베이스 상에 SQL을 수행하고 커넥션을 닫습니다.",
        content: `package com.greenwear.dao;

import com.greenwear.util.DBUtil;
import com.greenwear.util.XmlMapper;
import com.greenwear.vo.SubsidyVO;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class SubsidyDAO {

    /**
     * 과제 비목의 잔여 예산 조회
     */
    public long selectRemainingBudget(long researchId, String category) throws SQLException {
        // [XML Mapper 연동] 외부 XML에서 쿼리 아이디에 맞는 SQL 문자열 검색
        String sql = XmlMapper.getSql("subsidy.selectBudget");
        
        Connection conn = null;
        PreparedStatement pstmt = null;
        ResultSet rs = null;
        try {
            conn = DBUtil.getConnection();
            pstmt = conn.prepareStatement(sql);
            pstmt.setLong(1, researchId);
            pstmt.setString(2, category);
            
            rs = pstmt.executeQuery();
            if (rs.next()) {
                return rs.getLong("remaining_budget");
            }
            return 0L;
        } finally {
            DBUtil.close(conn, pstmt, rs);
        }
    }

    /**
     * 연구비 집행 트랜잭션 처리 (내역 삽입 및 한도 차감)
     */
    public boolean insertSubsidyTransaction(SubsidyVO vo) throws SQLException {
        String insertSql = XmlMapper.getSql("subsidy.insertApply");
        String updateSql = XmlMapper.getSql("subsidy.deductBudget");

        Connection conn = null;
        PreparedStatement pstmt1 = null;
        PreparedStatement pstmt2 = null;

        try {
            conn = DBUtil.getConnection();
            // [트랜잭션 시작] 수동 커밋 모드로 설정
            conn.setAutoCommit(false);

            // 1. 내역 테이블에 집행 정보 인서트
            pstmt1 = conn.prepareStatement(insertSql);
            pstmt1.setLong(1, vo.getResearchId());
            pstmt1.setString(2, vo.getCategory());
            pstmt1.setLong(3, vo.getAmount());
            pstmt1.setString(4, vo.getVendor());
            pstmt1.setString(5, vo.getPurpose());
            pstmt1.executeUpdate();

            // 2. 예산 과제 한도 테이블에서 금액 차감
            pstmt2 = conn.prepareStatement(updateSql);
            pstmt2.setLong(1, vo.getAmount());
            pstmt2.setLong(2, vo.getResearchId());
            pstmt2.setString(3, vo.getCategory());
            pstmt2.executeUpdate();

            // [커밋] 두 쿼리 모두 완벽 성공 시 영구 반영
            conn.commit();
            System.out.println("[SubsidyDAO] 연구비 집행 내역 DB 저장 및 예산 차감 성공 (Commit 완료)");
            return true;
        } catch (SQLException e) {
            if (conn != null) {
                // [롤백] 중간 에러 발생 시 예산 꼬임 방지를 위한 작업 취소
                conn.rollback();
                System.err.println("[SubsidyDAO] 에러 발생으로 트랜잭션 롤백 실행.");
            }
            throw e;
        } finally {
            if (conn != null) conn.setAutoCommit(true);
            DBUtil.close(pstmt1);
            DBUtil.close(pstmt2);
            DBUtil.close(conn);
        }
    }
}`
    },
    "subsidy-mapper-xml": {
        name: "resources/mapper/SubsidyMapper.xml",
        type: "xml",
        explanation: "MyBatis 스타일의 SQL Mapper 설정 파일입니다. 자바 소스코드와 데이터베이스의 SQL 질의문을 완전히 격리시켜 컴파일 없이 쿼리를 수정 관리할 수 있도록 구성된 XML 문서입니다.",
        content: `<?xml version="1.0" encoding="UTF-8"?>
<mapper namespace="subsidy">

    <!-- 특정 과제의 비목 잔액 조회 쿼리 -->
    <select id="selectBudget">
        SELECT remaining_budget
        FROM research_budgets
        WHERE research_id = ? 
          AND budget_category = ?
    </select>

    <!-- 연구비 청구 승인 건 삽입 쿼리 -->
    <insert id="insertApply">
        INSERT INTO subsidy_applies (research_id, budget_category, request_amount, vendor_name, purpose_detail, status, created_at)
        VALUES (?, ?, ?, ?, ?, 'APPROVED', NOW())
    </insert>

    <!-- 과제 예산 잔액 차감 쿼리 -->
    <update id="deductBudget">
        UPDATE research_budgets
        SET remaining_budget = remaining_budget - ?
        WHERE research_id = ? 
          AND budget_category = ?
    </update>

</mapper>`
    }
};

// 2. Basic Javascript Syntax Highlighter Engine using Regex
function highlightCode(code, type) {
    if (type === 'java') {
        return code
            // Escape HTML characters
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            // Comments
            .replace(/(\/\/.*)/g, '<span class="comment">$1</span>')
            .replace(/(\/\*\*[\s\S]*?\*\/)/g, '<span class="comment">$1</span>')
            // Strings
            .replace(/("[^"]*")/g, '<span class="string">$1</span>')
            // Annotations
            .replace(/(@\w+)/g, '<span class="keyword">$1</span>')
            // Keywords
            .replace(/\b(package|import|public|class|interface|implements|extends|private|protected|final|static|void|new|return|throws|throw|try|catch|finally|if|else|instanceof|synchronized|boolean|long|int|double)\b/g, '<span class="keyword">$1</span>')
            // Types
            .replace(/\b(String|HttpServletRequest|HttpServletResponse|HttpSession|ActionForward|Action|UserVO|UserDAO|UserProc|SubsidyVO|SubsidyDAO|SubsidyProc|XmlMapper|Connection|PreparedStatement|ResultSet|SQLException|Statement|Map|HashMap|System|System\.out|System\.err)\b/g, '<span class="type">$1</span>')
            // Methods
            .replace(/(\w+)(?=\()/g, '<span class="method">$1</span>')
            // Numbers
            .replace(/\b(\d+L|\d+)\b/g, '<span class="number">$1</span>');
    } else if (type === 'xml') {
        return code
            // Escape HTML tags slightly and parse tag tokens
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            // Comments
            .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="comment">$1</span>')
            // XML Attributes
            .replace(/\b([a-zA-Z0-9:-]+)=/g, '<span class="xml-attr">$1</span>=')
            // Strings
            .replace(/("[^"]*")/g, '<span class="string">$1</span>')
            // Tag boundaries
            .replace(/(&lt;\/?[a-zA-Z0-9:-]+|&gt;)/g, '<span class="xml-tag">$1</span>');
    }
    return code;
}

// 3. Simulated steps in the MVC pipeline
const simulationSteps = [
    {
        step: 1,
        stepName: "요청 전송 (Browser)",
        activeNode: "node-client",
        activeFile: "subsidy-apply-action",
        highlightLineStart: 18,
        highlightLineEnd: 46,
        logText: "HTTP POST /subsidy/apply.do 요청 발생 (파라미터: 과제ID=1, 비목=연구기자재비, 청구액=2,500,000원, 거래처=(주)그린웨어 테크놀로지)",
        logClass: "http-req",
        explanation: "사용자가 브라우저에서 '연구비 집행 승인 요청'을 클릭하면 브라우저는 백엔드로 데이터를 포함하여 POST /subsidy/apply.do HTTP 요청을 보냅니다."
    },
    {
        step: 2,
        stepName: "URL 라우팅 필터링 (web.xml)",
        activeNode: "node-config",
        activeFile: "web-xml",
        highlightLineStart: 27,
        highlightLineEnd: 32,
        logText: "web.xml 필터 검증 완료 -> *.do 요청 유형 감지로 DispatcherServlet 인스턴스로 바인딩 위임",
        logClass: "system-msg",
        explanation: "톰캣(WAS)은 web.xml 파일의 설정을 해석하여 확장자가 *.do로 끝나는 모든 요청은 DispatcherServlet 서블릿으로 라우팅되도록 가로챕니다."
    },
    {
        step: 3,
        stepName: "Front Controller 분배 (DispatcherServlet)",
        activeNode: "node-servlet",
        activeFile: "dispatcher-servlet",
        highlightLineStart: 45,
        highlightLineEnd: 81,
        logText: "DispatcherServlet: 요청 URI(/subsidy/apply.do) 분석 완료 -> actionMap에서 SubsidyApplyAction 매핑 객체 획득 -> execute() 호출",
        logClass: "servlet-log",
        explanation: "Front Controller인 DispatcherServlet은 ContextPath와 *.do를 잘라내고 매핑 맵에서 SubsidyApplyAction 객체를 찾아 execute()를 호출해 컨트롤에 처리를 넘깁니다."
    },
    {
        step: 4,
        stepName: "컨트롤러 파라미터 수집 (Action)",
        activeNode: "node-action",
        activeFile: "subsidy-apply-action",
        highlightLineStart: 28,
        highlightLineEnd: 45,
        logText: "SubsidyApplyAction: HTTP 리퀘스트 파라미터 수집 완료 -> SubsidyVO(DTO) 객체에 변수 바인딩 -> SubsidyProc.applySubsidy(vo) 전송",
        logClass: "action-log",
        explanation: "SubsidyApplyAction은 HTTP 요청 폼에 든 값들을 추출해 SubsidyVO(Value Object) 바구니 객체에 담고, 비즈니스 비 POJO 엔진인 SubsidyProc를 가동합니다."
    },
    {
        step: 5,
        stepName: "비즈니스 룰 검증 (Proc)",
        activeNode: "node-proc",
        activeFile: "subsidy-proc",
        highlightLineStart: 15,
        highlightLineEnd: 37,
        logText: "SubsidyProc: 과제 비목 예산 검증 동작 시작 -> SubsidyDAO.selectRemainingBudget() 호출하여 잔여 예산 파악 요청",
        logClass: "proc-log",
        explanation: "비즈니스 엔진(SubsidyProc)은 금액 유효성과 해당 과제의 남은 예산을 DAO에 물어봅니다. 이지바로의 핵심 한도 룰(잔액 부족 시 승인 반려)이 구현된 영역입니다."
    },
    {
        step: 6,
        stepName: "SQL 쿼리 로드 (DAO)",
        activeNode: "node-dao",
        activeFile: "subsidy-dao",
        highlightLineStart: 18,
        highlightLineEnd: 37,
        logText: "SubsidyDAO: 쿼리 요청 접수 -> XmlMapper.getSql('subsidy.selectBudget')를 통한 XML SQL 문자열 검색 실행",
        logClass: "dao-log",
        explanation: "SubsidyDAO는 데이터베이스 통신을 담당합니다. 쿼리문은 자바에 하드코딩되지 않고 유틸리티인 XmlMapper를 통해 XML 매퍼 구조체로부터 동적으로 가져옵니다."
    },
    {
        step: 7,
        stepName: "SQL 매핑 질의 (XML Mapper)",
        activeNode: "node-mapper",
        activeFile: "subsidy-mapper-xml",
        highlightLineStart: 4,
        highlightLineEnd: 10,
        logText: "XmlMapper: [subsidy.selectBudget] 쿼리 검색 성공 -> 'SELECT remaining_budget FROM research_budgets WHERE...' 전달",
        logClass: "db-log",
        explanation: "SubsidyMapper.xml 파일에 정의된 subsidy 네임스페이스의 selectBudget 쿼리를 메모리 캐시로부터 로딩하여 DAO에 반환합니다."
    },
    {
        step: 8,
        stepName: "데이터베이스 조회 및 트랜잭션 완료",
        activeNode: "node-db",
        activeFile: "subsidy-dao",
        highlightLineStart: 46,
        highlightLineEnd: 96,
        logText: "Database: 1번 과제 '연구기자재비' 잔액 10,000,000원 확인 -> 청구액 2,500,000원 승인 가능 판정 -> 트랜잭션 수행 (영수증 삽입 & 예산 차감) -> Commit 처리 완료",
        logClass: "db-log",
        explanation: "잔액(1,000만원)이 청구액(250만원) 이상이므로 DAO는 트랜잭션을 실행합니다. 1) 청구내역 Insert와 2) 잔액 차감 Update 쿼리를 하나의 세트로 묶어서 최종 커밋합니다."
    },
    {
        step: 9,
        stepName: "최종 응답 및 뷰 전달 (Response)",
        activeNode: "node-client",
        activeFile: "subsidy-apply-action",
        highlightLineStart: 38,
        highlightLineEnd: 44,
        logText: "SubsidyApplyAction: 결제 승인 완료 상태 수신 -> ActionForward 정보 설정 -> success.jsp 페이지로 포워드 완료 (브라우저 승인 메세지 렌더링)",
        logClass: "http-req",
        explanation: "비즈니스 프로세스가 승인을 반환하면 Action은 처리 결과 메시지를 Request Attribute에 저장하고 success.jsp 화면으로 넘겨 사용자에게 완료 페이지를 응답합니다."
    }
];

// 4. Learning Quiz Database
const quizQuestions = [
    {
        question: "1. 톰캣 같은 웹 컨테이너(WAS)가 브라우저의 '*.do' 요청을 가로채 Front Controller로 보내는 설정은 어디에 정의해야 할까요?",
        options: [
            "MyBatis XML 매퍼 파일의 <mapper> 태그 내부",
            "com.greenwear.action.Action 인터페이스 본문",
            "webapp/WEB-INF/web.xml 파일의 <servlet-mapping> 설정",
            "데이터베이스 SQL 테이블의 인덱스 제약 조건"
        ],
        answer: 2,
        explanation: "정답은 3번입니다. 웹 컨테이너에 서블릿 매핑 정보를 제공하여 특정 URL(예: *.do)을 특정 서블릿 클래스로 바인딩하는 역할은 web.xml 설정 파일이 담당합니다."
    },
    {
        question: "2. 이지바로(EZBaro) 시스템에서 '연구비 한도 검증 로직'은 왜 Action(컨트롤러)이 아닌 Proc(비즈니스/서비스) 클래스에 정의해야 할까요?",
        options: [
            "Action 클래스는 데이터베이스 커넥션 풀을 직접 조회하는 연산이 불가능하기 때문에",
            "서블릿 관련 HTTP 종속성(HttpServletRequest 등)이 없는 순수 자바 객체(POJO)로 분리해 독립된 테스트와 비즈니스 룰 재사용을 극대화하기 위해",
            "Proc 클래스가 오직 XML 파일을 직접 파싱할 수 있는 특수한 권한을 가지고 있어서",
            "JSP 화면 파일로 포워딩 처리를 더욱 빠르게 완료하기 위해"
        ],
        answer: 1,
        explanation: "정답은 2번입니다. Action은 웹 계층과 소통(파라미터 가공 및 페이지 이동)하며, 핵심 비즈니스 룰은 HTTP 환경이 배제된 독립적이고 객체지향적인 서비스 객체(Proc)가 맡아 결합도를 최소화합니다."
    },
    {
        question: "3. SubsidyDAO가 XML 매퍼의 쿼리를 조회하는 'XmlMapper.getSql(\"subsidy.selectBudget\")' 문장에서 핵심적인 매커니즘은 무엇입니까?",
        options: [
            "자바 메소드 이름을 분석해 데이터베이스 테이블 컬럼명을 자동으로 유추하는 인공지능 매커니즘",
            "애플리케이션 구동 시 XML 파일의 namespace(subsidy)와 쿼리 tag id(selectBudget)를 읽어 정적 메모리(Map)에 캐시해 두고 꺼내 쓰는 구조",
            "실시간으로 인터넷 망을 통해 원격 서버의 최신 XML 템플릿을 다운로드받아 번역하는 구조",
            "JSP 파일 내부의 HTML 텍스트 주석에서 쿼리 문자열을 읽어오는 동적 파싱 매커니즘"
        ],
        answer: 1,
        explanation: "정답은 2번입니다. XmlMapper는 애플리케이션 시작 시 XML에 설정된 namespace.id(예: subsidy.selectBudget) 형식의 고유 키를 기반으로 SQL 쿼리 본문을 맵에 저장해 둔 다음 자바 DAO의 조회 요청에 반환합니다."
    },
    {
        question: "4. 이지바로 영수증 데이터 삽입과 남은 예산 금액 차감(Deduct) 작업을 수행할 때, 일부 작업만 처리되거나 도중에 꼬이는 것을 방지하기 위해 DB autoCommit을 끄고 예외가 터지면 수행하는 DAO의 행동은 무엇입니까?",
        options: [
            "Connection.commit()을 강제로 실행해 중간 내용이라도 밀어 넣는다.",
            "Connection.rollback()을 호출해 트랜잭션 내에 발생한 모든 DB 수정을 취소하고 원상복구한다.",
            "web.xml 파일의 서블릿 맵을 삭제해 연결을 끊는다.",
            "JSP 에러 화면 500.jsp 파일 자체를 데이터베이스 파일 저장소로 강제 덮어쓴다."
        ],
        answer: 1,
        explanation: "정답은 2번입니다. 트랜잭션의 원자성(All or Nothing)을 보장하기 위해, 도중 예외가 발생하면 catch 블록에서 rollback()을 호출해 실행 중이던 데이터 수정 내역을 무효화합니다."
    }
];

// State variables
let currentSimStep = 0;
let simulationInterval = null;
let activeFileId = "web-xml";
let quizCurrentIndex = 0;
let quizScore = 0;

// Page elements
const codeContentArea = document.getElementById("code-content-area");
const activeFileTitle = document.getElementById("active-file-title");
const codeExplanationArea = document.getElementById("code-explanation-area");
const consoleLogs = document.getElementById("console-logs");
const diagramInfoText = document.getElementById("diagram-info-text");

// Initialize application
document.addEventListener("DOMContentLoaded", () => {
    // 1. Initial code view rendering
    renderCodeView("web-xml");

    // 2. Setup folder tree click handlers
    document.querySelectorAll(".tree-file").forEach(fileEl => {
        fileEl.addEventListener("click", (e) => {
            const fileId = fileEl.getAttribute("data-file");
            if (fileId) {
                renderCodeView(fileId);
            }
        });
    });

    // 3. Setup flow diagram click handlers
    document.querySelectorAll(".diagram-node").forEach(nodeEl => {
        nodeEl.addEventListener("click", () => {
            const stepNum = parseInt(nodeEl.getAttribute("data-step"));
            if (stepNum) {
                // Find matching simulation step or mapped file
                const stepData = simulationSteps.find(s => s.step === stepNum);
                if (stepData) {
                    highlightDiagramNode(stepData.activeNode);
                    renderCodeView(stepData.activeFile, stepData.highlightLineStart, stepData.highlightLineEnd);
                    diagramInfoText.innerHTML = `<strong>[${stepData.stepName}]</strong> ${stepData.explanation}`;
                    diagramInfoText.classList.add("highlight");
                    setTimeout(() => diagramInfoText.classList.remove("highlight"), 500);
                }
            }
        });
    });

    // 4. Simulator triggers
    document.getElementById("btn-run-simulation").addEventListener("click", startSimulation);

    // 5. Quiz setup
    loadQuizQuestion(0);
    document.getElementById("btn-next-question").addEventListener("click", handleNextQuizQuestion);
    document.getElementById("btn-reset-quiz").addEventListener("click", resetQuiz);

    // 6. Navigation active switching
    const navLinks = document.querySelectorAll(".nav-item");
    window.addEventListener("scroll", () => {
        let currentSection = "";
        const scrollPos = window.scrollY + 100;
        
        document.querySelectorAll("section").forEach(sec => {
            const top = sec.offsetTop;
            const height = sec.offsetHeight;
            if (scrollPos >= top && scrollPos < top + height) {
                currentSection = sec.getAttribute("id");
            }
        });

        navLinks.forEach(link => {
            link.classList.remove("active");
            if (link.getAttribute("href") === `#${currentSection}`) {
                link.classList.add("active");
            }
        });
    });
});

// Render Code to Viewport and Highlight specific lines
function renderCodeView(fileId, highlightStart = 0, highlightEnd = 0) {
    const file = fileDatabase[fileId];
    if (!file) return;

    activeFileId = fileId;
    activeFileTitle.textContent = file.name;
    
    // Highlight folder tree item
    document.querySelectorAll(".tree-file").forEach(el => el.classList.remove("active"));
    const treeBtn = document.getElementById(`file-btn-${fileId}`);
    if (treeBtn) treeBtn.classList.add("active");

    // Syntax highlight raw content
    const rawContent = file.content;
    const lines = rawContent.split("\n");
    let highlightedHtml = "";

    for (let i = 0; i < lines.length; i++) {
        const lineNum = i + 1;
        const lineContent = lines[i];
        const highlightedLineText = highlightCode(lineContent, file.type);
        
        const isHighlighted = (lineNum >= highlightStart && lineNum <= highlightEnd);
        const highlightClass = isHighlighted ? "highlight-line" : "";
        
        highlightedHtml += `<span class="line-row ${highlightClass}"><span class="line-number-gutter">${lineNum}</span>${highlightedLineText}</span>\n`;
    }

    codeContentArea.innerHTML = highlightedHtml;
    
    // Update explanation panel
    codeExplanationArea.innerHTML = `
        <h4>💡 [${file.name.split("/").pop()}] 파일 역할</h4>
        <p>${file.explanation}</p>
        ${highlightStart > 0 ? `<p class="alert-line-detail"><strong>실행 블록 (${highlightStart}~${highlightEnd}라인):</strong> 시뮬레이터가 현재 해당 클래스의 이 지점을 수행하며 연산을 지휘하고 있습니다.</p>` : ''}
    `;

    // Auto scroll to highlighted line
    if (highlightStart > 0) {
        setTimeout(() => {
            const container = document.querySelector(".code-viewport");
            const highlightEl = document.querySelector(".highlight-line");
            if (container && highlightEl) {
                const containerHeight = container.clientHeight;
                const elemTop = highlightEl.offsetTop;
                const elemHeight = highlightEl.clientHeight;
                container.scrollTop = elemTop - (containerHeight / 2) + (elemHeight / 2);
            }
        }, 100);
    }
}

// Diagram node highlight helpers
function highlightDiagramNode(nodeId) {
    document.querySelectorAll(".diagram-node").forEach(node => {
        node.classList.remove("active");
    });
    const targetNode = document.querySelector(`.${nodeId}`);
    if (targetNode) {
        targetNode.classList.add("active");
    }

    // Connectors flow highlights
    document.querySelectorAll(".flow-connector").forEach(conn => conn.classList.remove("active"));
    const stepNum = targetNode ? parseInt(targetNode.getAttribute("data-step")) : 0;
    for (let i = 1; i < stepNum; i++) {
        const connector = document.getElementById(`connector-${i}`);
        if (connector) connector.classList.add("active");
    }
}

// 5. Simulator Controller
function startSimulation() {
    // Prevent double clicking/multiple runs
    const runBtn = document.getElementById("btn-run-simulation");
    runBtn.disabled = true;
    runBtn.querySelector("span").textContent = "시뮬레이션 실행 중...";
    runBtn.style.opacity = "0.7";

    // Grab values from form
    const researchSelect = document.getElementById("research-id");
    const researchTitle = researchSelect.options[researchSelect.selectedIndex].text;
    const categorySelect = document.getElementById("budget-category");
    const categoryName = categorySelect.options[categorySelect.selectedIndex].text.split(" (")[0];
    const amountVal = parseInt(document.getElementById("request-amount").value).toLocaleString();
    const vendorVal = document.getElementById("vendor-name").value;
    const purposeVal = document.getElementById("purpose-detail").value;

    // Reset console
    consoleLogs.innerHTML = `
        <div class="console-line system-msg">🔄 [이지바로 백엔드] 시뮬레이션 환경 초기화 중...</div>
        <div class="console-line http-req">📤 [Client Browser] HTTP POST 요청 발송 -> /subsidy/apply.do [과제: ${researchTitle}]</div>
    `;

    currentSimStep = 0;
    const simSpeed = parseInt(document.getElementById("sim-speed").value);

    // Reset progress bar
    document.querySelectorAll(".progress-step").forEach(step => step.classList.remove("active"));

    // Run interval
    if (simulationInterval) clearInterval(simulationInterval);
    
    simulationInterval = setInterval(() => {
        if (currentSimStep >= simulationSteps.length) {
            // End simulation
            clearInterval(simulationInterval);
            runBtn.disabled = false;
            runBtn.querySelector("span").textContent = "집행 승인 요청 실행 (*.do)";
            runBtn.style.opacity = "1";
            
            // Console success log
            appendConsoleLog("🟢 [시스템] 결제 승인 프로세스가 성공적으로 종결되어 화면이 리다이렉트되었습니다.", "system-msg");
            return;
        }

        const stepData = simulationSteps[currentSimStep];
        
        // 1. Highlight Diagram Node & Connections
        highlightDiagramNode(stepData.activeNode);

        // 2. Open file and highlight code lines
        renderCodeView(stepData.activeFile, stepData.highlightLineStart, stepData.highlightLineEnd);

        // 3. Append execution log to console
        let processedLogText = stepData.logText
            .replace("연구기자재비", categoryName)
            .replace("2,500,000", amountVal)
            .replace("(주)그린웨어 테크놀로지", vendorVal);
            
        appendConsoleLog(`[${stepData.stepName}] ${processedLogText}`, stepData.logClass);

        // 4. Update diagram info text
        diagramInfoText.innerHTML = `<strong>[${stepData.stepName}]</strong> ${stepData.explanation}`;
        diagramInfoText.classList.add("highlight");
        setTimeout(() => diagramInfoText.classList.remove("highlight"), 300);

        // 5. Update mini progress bar
        const progressNode = document.querySelector(`.progress-step[data-progress="${currentSimStep + 1}"]`);
        if (progressNode) progressNode.classList.add("active");

        currentSimStep++;
    }, simSpeed);
}

function appendConsoleLog(text, className) {
    const logLine = document.createElement("div");
    logLine.className = `console-line ${className}`;
    logLine.textContent = text;
    consoleLogs.appendChild(logLine);
    consoleLogs.scrollTop = consoleLogs.scrollHeight;
}

// 6. Learning Quiz System Logic
function loadQuizQuestion(index) {
    const questionData = quizQuestions[index];
    document.getElementById("current-question-num").textContent = index + 1;
    document.getElementById("question-text").textContent = questionData.question;
    
    const container = document.getElementById("quiz-options-container");
    container.innerHTML = "";
    
    // Hide feedback box
    document.getElementById("quiz-feedback-box").style.display = "none";

    questionData.options.forEach((opt, idx) => {
        const btn = document.createElement("button");
        btn.className = "quiz-option";
        btn.textContent = opt;
        btn.addEventListener("click", () => handleSelectOption(idx, index));
        container.appendChild(btn);
    });
}

function handleSelectOption(selectedIdx, questionIdx) {
    const questionData = quizQuestions[questionIdx];
    const options = document.querySelectorAll(".quiz-option");
    
    // Disable all options
    options.forEach(opt => opt.disabled = true);

    const feedbackBox = document.getElementById("quiz-feedback-box");
    const statusText = document.getElementById("feedback-status");
    const descText = document.getElementById("feedback-desc");

    feedbackBox.style.display = "block";

    if (selectedIdx === questionData.answer) {
        // Correct Answer
        options[selectedIdx].classList.add("correct");
        feedbackBox.className = "quiz-feedback-box correct-fb";
        statusText.textContent = "정답입니다! 🎉";
        quizScore += 25; // 25 points per question (total 4 questions)
    } else {
        // Incorrect Answer
        options[selectedIdx].classList.add("incorrect");
        options[questionData.answer].classList.add("correct"); // show correct one
        feedbackBox.className = "quiz-feedback-box incorrect-fb";
        statusText.textContent = "오답입니다. ❌";
    }

    descText.textContent = questionData.explanation;
}

function handleNextQuizQuestion() {
    quizCurrentIndex++;
    if (quizCurrentIndex < quizQuestions.length) {
        loadQuizQuestion(quizCurrentIndex);
    } else {
        // Show Results
        document.getElementById("quiz-question-box").style.display = "none";
        document.getElementById("quiz-feedback-box").style.display = "none";
        document.getElementById("quiz-result-box").style.display = "block";
        document.getElementById("quiz-score-badge").style.display = "block";
        document.getElementById("quiz-score").textContent = quizScore;
        
        const correctCount = quizScore / 25;
        document.getElementById("correct-count-text").textContent = correctCount;

        // Visual evaluation message
        const evaluationEl = document.getElementById("result-evaluation-text");
        if (correctCount === 4) {
            evaluationEl.textContent = "완벽합니다! 이지바로 백엔드의 Servlet MVC 구조를 마스터하셨습니다. 당장 실무 프로젝트 코드를 분석하셔도 좋습니다!";
        } else if (correctCount >= 2) {
            evaluationEl.textContent = "훌륭합니다. 전반적인 서블릿 흐름을 잘 이해하고 계십니다. 시뮬레이터를 다시 한번 돌려보며 세부 코드를 다시 복습해보세요.";
        } else {
            evaluationEl.textContent = "조금 더 노력이 필요합니다. 각 개념 카드 설명과 코드의 주석 설명을 유심히 살펴보고 다시 도전해보세요!";
        }
    }
}

function resetQuiz() {
    quizCurrentIndex = 0;
    quizScore = 0;
    document.getElementById("quiz-question-box").style.display = "block";
    document.getElementById("quiz-result-box").style.display = "none";
    document.getElementById("quiz-score-badge").style.display = "none";
    loadQuizQuestion(0);
}
